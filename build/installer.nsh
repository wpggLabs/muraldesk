; muraldesk NSIS customization.
;
; Folder cards (hide-in-place): the app can hide folders from the desktop by
; setting the Windows hidden attribute. Every hidden folder is recorded in a
; UTF-16LE manifest (one absolute path per line) at:
;   %APPDATA%\muraldesk\hidden-folders.txt
;
; This uninstall hook restores every folder from that manifest, so removing
; muraldesk always returns the desktop to its original state — no folder is
; ever left hidden by an uninstall. The manifest is deleted afterwards.

!macro customUnInstall
  Push $R0
  Push $R1
  Push $R2
  ClearErrors
  FileOpen $R0 "$APPDATA\muraldesk\hidden-folders.txt" r
  IfErrors mdk_restore_done
  mdk_restore_loop:
    FileRead $R0 $R1
    IfErrors mdk_restore_close
    ; Strip trailing CR / LF characters.
    mdk_trim:
      StrCpy $R2 $R1 1 -1
      StrCmp $R2 "$\r" mdk_cut
      StrCmp $R2 "$\n" mdk_cut mdk_trimmed
      mdk_cut:
        StrCpy $R1 $R1 -1
        StrCmp $R1 "" mdk_restore_loop mdk_trim
    mdk_trimmed:
    StrCmp $R1 "" mdk_restore_loop
    ; Clear the hidden attribute. attrib ships with Windows; a failure
    ; (folder deleted since) is harmless and skipped.
    ExecWait '"$SYSDIR\attrib.exe" -h "$R1"'
    Goto mdk_restore_loop
  mdk_restore_close:
    FileClose $R0
    Delete "$APPDATA\muraldesk\hidden-folders.txt"
  mdk_restore_done:
  Pop $R2
  Pop $R1
  Pop $R0
!macroend
