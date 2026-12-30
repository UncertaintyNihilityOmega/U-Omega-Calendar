' Double-click this once after downloading. It puts the calendar's icon on the Desktop and in the Start menu, then opens it.
Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")
root = fso.GetParentFolderName(WScript.ScriptFullName)
If Not fso.FileExists(root & "\server.mjs") Or Not fso.FileExists(root & "\tools\make-launcher.ps1") Then
  MsgBox "Please unzip the whole folder first: right-click the downloaded file, choose Extract All, and open START-HERE there.", 48, "Calendar"
  WScript.Quit
End If
On Error Resume Next
sh.Run "node --version", 0, True
missing = (Err.Number <> 0)
Err.Clear
If missing Then
  If MsgBox("The calendar needs Node.js, a free program. Open its website now?" & vbCrLf & vbCrLf & "Install it with the normal settings, then open START-HERE again.", 36, "Calendar") = 6 Then sh.Run "https://nodejs.org/en/download"
  WScript.Quit
End If
made = sh.Run("powershell.exe -NoProfile -ExecutionPolicy Bypass -File """ & root & "\tools\make-launcher.ps1"" -Everywhere", 0, True)
sh.Run "wscript.exe """ & root & "\app\launch.vbs""", 0, False
If made = 0 Then sh.Popup "Done. From now on, open the calendar with its icon on your Desktop." & vbCrLf & "Keep this folder where it is: your notes are kept in it.", 15, "Calendar", 64
