#Requires -Version 5.1
param([string]$Package)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$dist = Join-Path $root 'dist'
$app = Join-Path $dist '太阳系漫游'
$lib = Join-Path $app '组件'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (!(Test-Path -LiteralPath $compiler)) { throw '需要 Windows x64 的 .NET Framework 4.x 编译器。' }

# Only use the pinned local NuGet archive. This build does not run the application.
if (!$Package) { $Package = Join-Path $root 'microsoft.web.webview2.1.0.3537.50.nupkg' }
$expected = '5EA526BBD728ADDA0DA4D31219267E96460494A427E4894C4E09D9F320F4B9AA'
if ((Get-FileHash -LiteralPath $Package -Algorithm SHA256).Hash -ne $expected) {
    throw 'WebView2 SDK SHA-256 校验失败。'
}
& node (Join-Path $PSScriptRoot 'build.cjs')
if ($LASTEXITCODE -ne 0) { throw 'HTML build failed' }
New-Item -ItemType Directory -Force -Path $lib | Out-Null
Add-Type -AssemblyName System.IO.Compression.FileSystem
$entries = @(
    'lib/net462/Microsoft.Web.WebView2.Core.dll',
    'lib/net462/Microsoft.Web.WebView2.WinForms.dll',
    'runtimes/win-x64/native/WebView2Loader.dll',
    'LICENSE.txt', 'NOTICE.txt'
)
$zip = [IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $Package).Path)
try {
    foreach ($entry in $entries) {
        $item = $zip.GetEntry($entry)
        if (!$item) { throw "Missing SDK entry $entry" }
        [IO.Compression.ZipFileExtensions]::ExtractToFile($item, (Join-Path $lib $item.Name), $true)
    }
} finally { $zip.Dispose() }
Copy-Item -LiteralPath (Join-Path $dist 'solar-atlas.html') -Destination (Join-Path $app '太阳系漫游.html') -Force
Copy-Item -LiteralPath (Join-Path $root 'docs/usage.zh-CN.txt') -Destination (Join-Path $app '使用说明.txt') -Force
Copy-Item -LiteralPath (Join-Path $root 'docs/credits.zh-CN.txt') -Destination (Join-Path $app '资料与授权.txt') -Force
$icon = Join-Path $root 'assets/atlas.ico'
$exe = Join-Path $app '启动太阳系.exe'
$source = Join-Path $root 'src/Shell.cs'
& $compiler /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 "/win32icon:$icon" "/out:$exe" /reference:System.dll /reference:Accessibility.dll /reference:System.Drawing.dll /reference:System.Windows.Forms.dll /reference:System.Core.dll "/reference:$lib\Microsoft.Web.WebView2.Core.dll" "/reference:$lib\Microsoft.Web.WebView2.WinForms.dll" $source
if ($LASTEXITCODE -ne 0) { throw 'Windows build failed' }
Write-Output "Built $app"
