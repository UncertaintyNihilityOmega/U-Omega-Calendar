# Makes "UΩ Calendar.lnk" in the project folder. With -Everywhere also on the Desktop and in the Start menu. With -Existing only where it is already
# (server.mjs does that when another icon is chosen in Settings). The icon is the one chosen in Settings.
# START-HERE.vbs runs this. Run it again if the folder is moved or renamed.
param([switch]$Everywhere, [switch]$Existing, [string]$Icon)
$root = Split-Path $PSScriptRoot -Parent
if (-not $Icon) { try { $Icon = (Get-Content -LiteralPath "$root\notes\settings.json" -Raw -Encoding UTF8 -ErrorAction Stop | ConvertFrom-Json).icon } catch { } }
if ($Icon -notin 'week', 'sakura', 'lily') { $Icon = 'week' }
$name = "U$([char]0x03A9) Calendar"
$exe = "$env:SystemRoot\System32\wscript.exe"
# The usual WScript.Shell object cannot write the Omega sign in a path, so this uses the Unicode shell interface.
Add-Type @'
using System; using System.Runtime.InteropServices; using System.Runtime.InteropServices.ComTypes; using System.Text;
[ComImport, Guid("00021401-0000-0000-C000-000000000046")] class ShellLinkObj {}
[ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("000214F9-0000-0000-C000-000000000046")]
interface IShellLinkW {
  void GetPath([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder f, int c, IntPtr d, uint fl); void GetIDList(out IntPtr p); void SetIDList(IntPtr p);
  void GetDescription([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder n, int c); void SetDescription([MarshalAs(UnmanagedType.LPWStr)] string n);
  void GetWorkingDirectory([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder d, int c); void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)] string d);
  void GetArguments([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder a, int c); void SetArguments([MarshalAs(UnmanagedType.LPWStr)] string a);
  void GetHotkey(out short h); void SetHotkey(short h); void GetShowCmd(out int s); void SetShowCmd(int s);
  void GetIconLocation([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder i, int c, out int n); void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)] string i, int n);
  void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)] string r, uint x); void Resolve(IntPtr h, uint f); void SetPath([MarshalAs(UnmanagedType.LPWStr)] string f);
}
public static class UoLink {
  public static void Save(string file, string exe, string args, string dir, string icon, string desc) {
    var l = (IShellLinkW)new ShellLinkObj(); l.SetPath(exe); l.SetArguments(args); l.SetWorkingDirectory(dir); l.SetIconLocation(icon, 0); l.SetDescription(desc); ((IPersistFile)l).Save(file, true);
  }
  public static string Read(string file) {
    var l = (IShellLinkW)new ShellLinkObj(); ((IPersistFile)l).Load(file, 0); var a = new StringBuilder(2048); var i = new StringBuilder(1024); var p = new StringBuilder(1024); int n;
    l.GetPath(p, 1024, IntPtr.Zero, 0); l.GetArguments(a, 2048); l.GetIconLocation(i, 1024, out n); return p + "\n" + a + "\n" + i;
  }
}
'@
$places = @($root); if ($Everywhere -or $Existing) { $places += [Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs') }
foreach ($place in $places) {
  $file = Join-Path $place "$name.lnk"; if ($Existing -and -not (Test-Path -LiteralPath $file)) { continue }
  [UoLink]::Save($file, $exe, "`"$(Join-Path $root 'app\launch.vbs')`"", $root, (Join-Path $root "app\icons\$Icon.ico"), $name)
  [UoLink]::Read($file)
}
