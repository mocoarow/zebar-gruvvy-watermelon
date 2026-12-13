[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$env:WSL_UTF8 = '1'

$IntervalMs = 1000
$dir = Join-Path $env:USERPROFILE '.glzr\claude-status'
$bootDate = (Get-CimInstance Win32_OperatingSystem).LastBootUpTime.ToUniversalTime()
$bootTime = $bootDate.ToString('o')
$parentId = (Get-CimInstance Win32_Process -Filter "ProcessId=$PID").ParentProcessId
$parent = Get-Process -Id $parentId -ErrorAction SilentlyContinue

function Read-StatusFile([IO.FileInfo]$item) {
    try {
        $stream = [IO.File]::Open($item.FullName, 'Open', 'Read', 'ReadWrite, Delete')
        try {
            $reader = New-Object IO.StreamReader($stream, [Text.UTF8Encoding]::new($false))
            $content = $reader.ReadToEnd()
        } finally {
            $stream.Dispose()
        }
        return @{
            name    = $item.Name
            mtime   = $item.LastWriteTimeUtc.ToString('o')
            content = $content
        }
    } catch {
        return $null
    }
}

$NamePattern = '^[A-Za-z0-9._-]+$'

# Returns $null only when wsl.exe cannot be launched. The exit code is ignored:
# with no running distro it prints a localized message that fails $NamePattern.
function Get-RunningDistros {
    try {
        $lines = & wsl.exe --list --running --quiet 2>$null
    } catch {
        return $null
    }
    $names = @()
    foreach ($line in $lines) {
        $name = ([string]$line -replace '[\x00\uFEFF]', '').Trim()
        if ($name -match $NamePattern) { $names += $name }
    }
    return , $names
}

function Get-BootId([string]$distro) {
    try {
        $id = (Get-Content -LiteralPath "\\wsl.localhost\$distro\proc\sys\kernel\random\boot_id" -Raw -ErrorAction Stop).Trim()
        if ($id) { return $id }
    } catch {}
    return $null
}

function ConvertFrom-StatusContent([string]$content) {
    try { return ($content | ConvertFrom-Json -ErrorAction Stop) } catch { return $null }
}

# A file whose pid is known dead (or from an earlier boot) never comes back,
# so it is remembered by name and mtime and WSL is not touched for it again.
$script:DeadFiles = @{}

function Get-FileKey([IO.FileInfo]$item) {
    return "$($item.Name)|$($item.LastWriteTimeUtc.Ticks)"
}

function Update-FileCaches($items, $running) {
    $dead = @{}
    $pidless = @{}
    foreach ($item in $items) {
        $key = Get-FileKey $item
        if ($script:DeadFiles.ContainsKey($key)) { $dead[$key] = $true }
        $distro = $script:PidlessFiles[$key]
        if ($distro -and $running -contains $distro) { $pidless[$key] = $distro }
    }
    $script:DeadFiles = $dead
    $script:PidlessFiles = $pidless
}

# Same boot, no pid to probe: the result cannot change until the distro restarts.
$script:PidlessFiles = @{}

function Test-PidlessCurrentBoot($status, [hashtable]$distros) {
    $fileBootId = ([string]$status.boot_id).Trim()
    return -not (Test-ValidPid $status.pid) -and $fileBootId -and $fileBootId -eq $distros[[string]$status.distro]
}

function Test-ValidPid($procId) {
    return ($procId -is [int] -or $procId -is [long]) -and $procId -gt 0
}

# Test-Path also returns false when the share fails, which must not be cached as dead.
function Get-ProcPidExists([string]$distro, $procId) {
    if (Test-Path -LiteralPath "\\wsl.localhost\$distro\proc\$procId") { return $true }
    if (-not (Test-Path -LiteralPath "\\wsl.localhost\$distro\proc\self")) { return $null }
    return $false
}

# Touching a stopped distro's UNC path boots it, so only query running ones.
function Resolve-PidExists($status, $running, [hashtable]$distros) {
    $distro = [string]$status.distro
    if ($distro -notmatch $NamePattern -or $running -notcontains $distro) { return $null }
    $fileBootId = ([string]$status.boot_id).Trim()
    $validPid = Test-ValidPid $status.pid
    if (-not $validPid -and -not $fileBootId) { return $null }
    if (-not $distros.ContainsKey($distro)) { $distros[$distro] = Get-BootId $distro }
    if ($null -eq $distros[$distro]) { return $null }
    if ($fileBootId -and $fileBootId -ne $distros[$distro]) { return $false }
    if (-not $validPid) { return $null }
    return Get-ProcPidExists $distro $status.pid
}

function Get-PidExists([IO.FileInfo]$item, [string]$content, $running, [hashtable]$distros) {
    $key = Get-FileKey $item
    if ($script:DeadFiles.ContainsKey($key)) { return $false }
    if ($script:PidlessFiles.ContainsKey($key)) { return $null }
    if ($item.LastWriteTimeUtc -lt $bootDate -or $null -eq $running) { return $null }
    $status = ConvertFrom-StatusContent $content
    if ($null -eq $status) { return $null }
    $exists = Resolve-PidExists $status $running $distros
    if ($exists -is [bool] -and -not $exists) { $script:DeadFiles[$key] = $true }
    if ($null -eq $exists -and (Test-PidlessCurrentBoot $status $distros)) {
        $script:PidlessFiles[$key] = [string]$status.distro
    }
    return $exists
}

function Get-Snapshot {
    $items = @()
    if (Test-Path -LiteralPath $dir) {
        $items = @(Get-ChildItem -LiteralPath $dir -Filter '*.json' -File -ErrorAction SilentlyContinue)
    }
    $running = if ($items.Count -gt 0) { Get-RunningDistros } else { $null }
    Update-FileCaches $items $running
    $distros = @{}
    $files = @()
    foreach ($item in $items) {
        $entry = Read-StatusFile $item
        if ($null -eq $entry) { continue }
        $entry.pidExists = Get-PidExists $item $entry.content $running $distros
        $files += $entry
    }
    $snapshot = @{ bootTime = $bootTime; files = @($files); distros = $distros }
    if ($null -ne $running) { $snapshot.running = @($running) }
    return $snapshot | ConvertTo-Json -Compress -Depth 4
}

$previous = $null
while ($null -ne $parent -and -not $parent.HasExited) {
    $current = Get-Snapshot
    if ($current -ne $previous) {
        [Console]::Out.WriteLine($current)
        [Console]::Out.Flush()
        $previous = $current
    }
    Start-Sleep -Milliseconds $IntervalMs
}
