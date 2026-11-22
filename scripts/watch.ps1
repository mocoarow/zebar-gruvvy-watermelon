[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)

$IntervalMs = 1000
$dir = Join-Path $env:USERPROFILE '.glzr\claude-status'
$bootTime = (Get-CimInstance Win32_OperatingSystem).LastBootUpTime.ToUniversalTime().ToString('o')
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

function Get-Snapshot {
    $files = @()
    if (Test-Path -LiteralPath $dir) {
        foreach ($item in Get-ChildItem -LiteralPath $dir -Filter '*.json' -File -ErrorAction SilentlyContinue) {
            $entry = Read-StatusFile $item
            if ($null -ne $entry) { $files += $entry }
        }
    }
    return @{ bootTime = $bootTime; files = @($files) } | ConvertTo-Json -Compress -Depth 4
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
