param(
    [string]$Sdk = $env:ANDROID_HOME,
    [string]$SigningDir = "$env:USERPROFILE\.android\gulp"
)
$ErrorActionPreference = 'Stop'
if (-not $Sdk) { throw 'Set ANDROID_HOME or pass -Sdk pointing at the Android SDK.' }
$tools = Join-Path $Sdk 'build-tools\35.0.0'
$platform = Join-Path $Sdk 'platforms\android-35\android.jar'
$source = Join-Path $PSScriptRoot 'app\src\main'
$output = Join-Path $PSScriptRoot 'build'
$work = Join-Path $output ([guid]::NewGuid().ToString())
$classes = Join-Path $work 'classes'
$apk = Join-Path $work 'Gulp.apk'
New-Item -Type Directory -Path $classes | Out-Null

function Invoke-BuildTool {
    param([string]$Program)
    & $Program @args
    if ($LASTEXITCODE -ne 0) { throw "$Program failed with exit code $LASTEXITCODE" }
}

Invoke-BuildTool "$tools\aapt2.exe" compile --dir "$source\res" -o "$work\resources.zip"
Invoke-BuildTool "$tools\aapt2.exe" link -I $platform --manifest "$source\AndroidManifest.xml" -A "$source\assets" -o "$work\unsigned.apk" "$work\resources.zip"
Invoke-BuildTool javac.exe -encoding UTF-8 --release 8 -classpath $platform -d $classes "$source\java\com\vldsam95\gulp\MainActivity.java"
Invoke-BuildTool jar.exe cf "$work\classes.jar" -C $classes .
Invoke-BuildTool java.exe -cp "$tools\lib\d8.jar" com.android.tools.r8.D8 --release --min-api 26 --lib $platform --output $work "$work\classes.jar"
Invoke-BuildTool jar.exe uf "$work\unsigned.apk" -C $work classes.dex
Invoke-BuildTool "$tools\zipalign.exe" -f 4 "$work\unsigned.apk" "$work\aligned.apk"

$key = Join-Path $SigningDir 'gulp-release.p12'
$passFile = Join-Path $SigningDir 'password.dpapi'
$temporaryPassword = !$env:GULP_KEY_PASS
try {
    if ($temporaryPassword) {
        $secure = Get-Content -LiteralPath $passFile | ConvertTo-SecureString
        $env:GULP_KEY_PASS = [System.Net.NetworkCredential]::new('', $secure).Password
    }
    Invoke-BuildTool java.exe -jar "$tools\lib\apksigner.jar" sign --ks $key --ks-key-alias gulp --ks-pass env:GULP_KEY_PASS --out $apk "$work\aligned.apk"
} finally {
    if ($temporaryPassword) { Remove-Item Env:GULP_KEY_PASS -ErrorAction SilentlyContinue }
}
Invoke-BuildTool java.exe -jar "$tools\lib\apksigner.jar" verify --verbose $apk
Invoke-BuildTool "$tools\zipalign.exe" -c 4 $apk
Copy-Item -LiteralPath $apk -Destination "$output\Gulp.apk" -Force
Write-Output "$output\Gulp.apk"
