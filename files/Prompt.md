
PS D:\GAME_STUDIO_WORKSPACE> 
PS D:\GAME_STUDIO_WORKSPACE> $roots = @(
>>     "D:\react three\october-73",
>>     "D:\react three\SalahEldin_CharacterFactory",
>>     "D:\GAME_STUDIO_WORKSPACE"
>> )
PS D:\GAME_STUDIO_WORKSPACE> 
PS D:\GAME_STUDIO_WORKSPACE> foreach ($root in $roots) {
>>     Write-Host "`n========================================"
>>     Write-Host "DIRECTORY: $root"
>>     Write-Host "========================================"
>> 
>>     if (!(Test-Path -LiteralPath $root)) {
>>         Write-Host "NOT FOUND"
>>         continue
>>     }
>> 
>>     $stack = [System.Collections.Generic.Stack[string]]::new()
>>     $stack.Push($root)
>> 
>>     $files = [System.Collections.Generic.List[object]]::new()
>>     $errors = 0
>>     $folders = 0
>> 
>>     while ($stack.Count -gt 0) {
>>         $current = $stack.Pop()
>> 
>>         try {
>>             foreach ($item in (Get-ChildItem -LiteralPath $current -Force -ErrorAction Stop)) {
>>                 if ($item.PSIsContainer) {
>>                     if (($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -eq 0) {
>>                         $folders++
>>                         $stack.Push($item.FullName)
>>                     }
>>                 }
>>                 else {
>>                     $files.Add($item)
>>                 }
>>             }
>>         }
>>         catch {
>>             $errors++
>>             Write-Warning "Cannot inspect: $current"
>>         }
>>     }
>> 
>>     $totalBytes = ($files | Measure-Object -Property Length -Sum).Sum
>>     if ($null -eq $totalBytes) { $totalBytes = 0 }
>> 
>>     [PSCustomObject]@{
>>         Directory = $root
>>         Files = $files.Count
>>         Folders = $folders
>>         TotalGB = [math]::Round($totalBytes / 1GB, 3)
>>         TotalMB = [math]::Round($totalBytes / 1MB, 2)
>>         UnreadableLocations = $errors
>>     } | Format-List
>> 
>>     Write-Host "GIT AND LFS:"
>>     foreach ($sub in @(".git", ".git\lfs", ".git\lfs\objects")) {
>>         $path = Join-Path $root $sub
>>         if (Test-Path -LiteralPath $path) {
>>             $sum = (Get-ChildItem -LiteralPath $path -File -Force -Recurse -ErrorAction SilentlyContinue |
>>                 Measure-Object -Property Length -Sum).Sum
>>             [PSCustomObject]@{
>>                 Path = $sub
>>                 SizeGB = [math]::Round(($sum / 1GB), 3)
>>             }
>>         }
>>     } | Format-Table -AutoSize
>> 
>>     Write-Host "TOP 15 LARGEST FILES:"
>>     $files |
>>         Sort-Object Length -Descending |
>>         Select-Object -First 15 @{
>>             Name="SizeMB"; Expression={[math]::Round($_.Length / 1MB, 2)}
>>         }, FullName |
>>         Format-Table -AutoSize
>> 
>>     Write-Host "EXTENSION TOTALS:"
>>     $files |
>>         Group-Object Extension |
>>         ForEach-Object {
>>             [PSCustomObject]@{
>>                 Extension = if ($_.Name) { $_.Name } else { "(no extension)" }
>>                 Files = $_.Count
>>                 SizeGB = [math]::Round(
>>                     (($_.Group | Measure-Object Length -Sum).Sum / 1GB), 3
>>                 )
>>             }
>>         } |
>>         Sort-Object SizeGB -Descending |
>>         Format-Table -AutoSize
>> }
At line:63 char:7
+     } | Format-Table -AutoSize
+       ~
An empty pipe element is not allowed.
    + CategoryInfo          : ParserError: (:) [], ParentContainsErrorRecordException
    + FullyQualifiedErrorId : EmptyPipeElement
 
PS D:\GAME_STUDIO_WORKSPACE> 
PS D:\GAME_STUDIO_WORKSPACE> Write-Host "`n========================================"

========================================
PS D:\GAME_STUDIO_WORKSPACE> Write-Host "DRIVE D CAPACITY"
DRIVE D CAPACITY
PS D:\GAME_STUDIO_WORKSPACE> Write-Host "========================================"
========================================
PS D:\GAME_STUDIO_WORKSPACE> 
PS D:\GAME_STUDIO_WORKSPACE> Get-PSDrive D | Select-Object Name,
>>     @{Name="UsedGB";Expression={[math]::Round($_.Used / 1GB, 2)}},
>>     @{Name="FreeGB";Expression={[math]::Round($_.Free / 1GB, 2)}} |
>>     Format-List


Name   : D
UsedGB : 130.51
FreeGB : 357.77
