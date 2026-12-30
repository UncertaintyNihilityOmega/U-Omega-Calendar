# Builds download\U-Omega-Calendar.apk without Android Studio.
#   .\build.ps1            build the app and show the SHA-1 that Google asks for
#   .\build.ps1 -Install   build it and install it on a phone connected by USB
#   .\build.ps1 -Tools D   use the tools in folder D
# The first run downloads about 320 MB of tools into android\.tools (safe to delete).
# Google's tools are covered by the Android SDK licence: https://developer.android.com/studio/terms
param([switch]$Install, [string]$Tools)
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
# The Android tools cannot open a folder with a letter like Ω in its name, so use Windows' short name for it.
$root = (New-Object -ComObject Scripting.FileSystemObject).GetFolder($PSScriptRoot).ShortPath; $repo = Split-Path $root; $out = "$root\build"; if (-not $Tools) { $Tools = "$root\.tools" }
if ($root -match '[^\x20-\x7e]') { throw 'Please move the project into a folder with plain letters in its name.' }
function Invoke-Tool { $exe, $rest = $args; & $exe @rest; if ($LASTEXITCODE) { throw "$(Split-Path $exe -Leaf) failed" } }

foreach ($d in @(
  @{ name = 'jdk'; url = 'https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.13.1%2B2/OpenJDK21U-jdk_x64_windows_hotspot_21.0.13.1_2.zip'; alg = 'SHA256'; hash = 'bbebea1469996b276683c9299c227b294f85c847039c82633218186a4ad4fbf2' }
  @{ name = 'platform'; url = 'https://dl.google.com/android/repository/platform-36_r02.zip'; alg = 'SHA1'; hash = '2c1a80dd4d9f7d0e6dd336ec603d9b5c55a6f576' }
  @{ name = 'build-tools'; url = 'https://dl.google.com/android/repository/build-tools_r36.1_windows.zip'; alg = 'SHA1'; hash = '95f048ae758dad90617975fe3f787f038b03338c' }
  @{ name = 'platform-tools'; url = 'https://dl.google.com/android/repository/platform-tools_r37.0.4-win.zip'; alg = 'SHA1'; hash = '1f41bf0a29e264e62226a9800c7e5b7c0f2b39e8' })) {
  if (Test-Path "$Tools\$($d.name)") { continue }
  New-Item -ItemType Directory -Force "$Tools\dl" | Out-Null; $zip = "$Tools\dl\$($d.name).zip"; Write-Host "Downloading $($d.name)..."; Invoke-Tool curl.exe -sSfL -o $zip $d.url
  if ((Get-FileHash $zip -Algorithm $d.alg).Hash -ne $d.hash) { Remove-Item $zip; throw "The $($d.name) download is damaged. Run this again." }
  Expand-Archive $zip "$Tools\tmp" -Force; Move-Item (Get-ChildItem "$Tools\tmp" -Directory)[0].FullName "$Tools\$($d.name)"; Remove-Item -Recurse "$Tools\tmp"; Remove-Item $zip
}
$java = "$Tools\jdk\bin\java.exe"; $keytool = "$Tools\jdk\bin\keytool.exe"; $bt = "$Tools\build-tools"; $android = "$Tools\platform\android.jar"
if (Test-Path $out) { Remove-Item -Recurse -Force $out }
New-Item -ItemType Directory -Force "$out\classes", "$out\assets\app\js", "$out\assets\app\css", "$out\assets\app\fonts", "$out\assets\app\soon", "$out\assets\app\icons", "$repo\download" | Out-Null
Copy-Item "$repo\app\index.html", "$repo\app\sky.webp", "$repo\app\leaves.webp", "$repo\app\cherry*.webp", "$repo\app\icon.png", "$repo\app\icon-192.png" "$out\assets\app"; foreach ($d in 'js', 'css', 'fonts', 'soon') { Copy-Item "$repo\app\$d\*" "$out\assets\app\$d" }; Copy-Item "$repo\app\icons\week.png", "$repo\app\icons\sakura.png", "$repo\app\icons\lily.png" "$out\assets\app\icons"

# year, month, day, hour and ten minutes: every build is newer than the one before
$now = Get-Date; $code = $now.ToString('yyMMddHH') + [Math]::Floor($now.Minute / 10)
Invoke-Tool "$bt\aapt2.exe" compile --dir "$root\res" -o "$out\res.zip"
Invoke-Tool "$bt\aapt2.exe" link -o "$out\app.zip" -I $android --manifest "$root\AndroidManifest.xml" --min-sdk-version 26 --target-sdk-version 34 --version-code $code --version-name '0.1' "$out\res.zip"
$sources = Get-ChildItem "$root\src" -Recurse -Filter *.java -Name | ForEach-Object { "$root\src\$_" } # not FullName: that brings the long name back
Invoke-Tool "$Tools\jdk\bin\javac.exe" -encoding UTF-8 '-Xlint:-options,-deprecation' -nowarn --release 17 -cp $android -d "$out\classes" @sources
$classes = Get-ChildItem "$out\classes" -Recurse -Filter *.class -Name | ForEach-Object { "$out\classes\$_" }
Invoke-Tool $java -cp "$bt\lib\d8.jar" com.android.tools.r8.D8 --release --min-api 26 --lib $android --output $out @classes
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::Open("$out\app.zip", 'Update'); [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, "$out\classes.dex", 'classes.dex')
# aapt2 on Windows would pack these with backslashes, and then no phone finds them
Get-ChildItem "$out\assets" -Recurse -File -Name | ForEach-Object { [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, "$out\assets\$_", 'assets/' + $_.Replace('\', '/')) }; $zip.Dispose()
Invoke-Tool "$bt\zipalign.exe" -f 4 "$out\app.zip" "$out\aligned.apk"

# Android and Google both know the app by this key. It is not in git. Keep a copy: without it the app cannot be updated.
$key = "$root\signing.jks"; $pass = 'uomega-calendar'
if (-not (Test-Path $key)) { Invoke-Tool $keytool -genkeypair -keystore $key -storepass $pass -alias calendar -keyalg RSA -keysize 3072 -validity 20000 -dname 'CN=U-Omega Calendar' }
$apk = "$repo\download\U-Omega-Calendar.apk"
Invoke-Tool $java -jar "$bt\lib\apksigner.jar" sign --ks $key --ks-pass "pass:$pass" --v4-signing-enabled false --out $apk "$out\aligned.apk"; Invoke-Tool $java -jar "$bt\lib\apksigner.jar" verify $apk
[IO.File]::WriteAllText("$repo\download\version.json", "{`"code`":$code,`"sha256`":`"$((Get-FileHash $apk -Algorithm SHA256).Hash.ToLower())`"}`n") # the app looks here for updates
Remove-Item -Recurse -Force $out; Write-Host "Built: download\U-Omega-Calendar.apk ($([Math]::Round((Get-Item $apk).Length / 1MB, 1)) MB)"
& $keytool -list -v -keystore $key -storepass $pass | Select-String 'SHA1:' | ForEach-Object { Write-Host "For Google:$($_.Line -replace '.*SHA1:', ' SHA-1')" }
if ($Install) {
  $adb = "$Tools\platform-tools\adb.exe"; $phones = @(& $adb devices | Select-Object -Skip 1 | Where-Object { $_ -match '\S' })
  if (-not $phones) { throw 'No phone found. Turn on USB debugging, plug the phone in, and unlock it.' }; if ($phones -match 'unauthorized') { throw 'Tap Allow on the phone, then run this again.' }
  Invoke-Tool $adb install -r $apk
}
