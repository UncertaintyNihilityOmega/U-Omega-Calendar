' Starts the small local server without a console window. It opens the app and closes itself later.
Set fso = CreateObject("Scripting.FileSystemObject")
root = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
Set sh = CreateObject("WScript.Shell")
On Error Resume Next
sh.Run "node """ & root & "\server.mjs"" --open", 0, False
If Err.Number <> 0 Then MsgBox "Node.js was not found. Install it from nodejs.org, then open the calendar again.", 48, "Calendar"
