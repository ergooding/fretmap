' Fretmap in its own window: starts serve.js hidden (if it isn't already running), then opens
' http://localhost:8000/ as a Chrome app window titled "Fretmap". Double-click it, or make a desktop shortcut to it.
' The server keeps running after the window closes; the next launch reuses it.
Option Explicit
Const URL = "http://localhost:8000/"
Dim sh, fso, i
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

Function Up()
  Dim x
  Up = False
  On Error Resume Next
  Set x = CreateObject("MSXML2.ServerXMLHTTP")
  x.setTimeouts 500, 500, 500, 500
  x.open "GET", URL, False
  x.send
  If Err.Number = 0 Then Up = (x.status = 200)
  On Error GoTo 0
End Function

If Not Up() Then
  sh.CurrentDirectory = fso.GetParentFolderName(WScript.ScriptFullName)
  sh.Run "node serve.js", 0, False
  For i = 1 To 20
    WScript.Sleep 250
    If Up() Then Exit For
  Next
  If Not Up() Then
    MsgBox "Fretmap's server didn't start. Is Node.js installed? Try npm start in this folder to see why.", 48, "Fretmap"
    WScript.Quit 1
  End If
End If

sh.Run "cmd /c start """" chrome --app=" & URL, 0, False
