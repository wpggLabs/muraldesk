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
;
; IMPORTANT: NSIS compiles in Unicode mode, but FileRead still reads bytes as
; ANSI (breaking on the 0x00 high bytes of UTF-16LE). FileReadUTF16LE must
; be used so non-ASCII and ASCII UTF-16LE paths are decoded intact.

!macro customUnInstall
  Push $R0
  Push $R1
  Push $R2
  Push $R3
  ClearErrors
  FileOpen $R0 "$APPDATA\muraldesk\hidden-folders.txt" r
  IfErrors mdk_restore_done
  ; Skip a leading UTF-16LE BOM (0xFF 0xFE) if present; otherwise rewind.
  FileReadByte $R0 $R2
  IfErrors mdk_restore_close
  FileReadByte $R0 $R3
  IfErrors mdk_restore_close
  IntCmp $R2 255 0 mdk_rewind mdk_rewind
  IntCmp $R3 254 mdk_restore_loop mdk_rewind mdk_rewind
  mdk_rewind:
    FileSeek $R0 0 SET
  mdk_restore_loop:
    FileReadUTF16LE $R0 $R1
    IfErrors mdk_restore_close
    ; Strip trailing CR / LF characters.
    mdk_trim:
      StrCmp $R1 "" mdk_restore_loop
      StrCpy $R2 $R1 1 -1
      StrCmp $R2 "$\r" mdk_cut
      StrCmp $R2 "$\n" mdk_cut mdk_trimmed
      mdk_cut:
        StrCpy $R1 $R1 -1
        Goto mdk_trim
    mdk_trimmed:
    StrCmp $R1 "" mdk_restore_loop
    ; Guard against paths starting with flag characters ('-' or '/').
    StrCpy $R2 $R1 1
    StrCmp $R2 "-" mdk_restore_loop
    StrCmp $R2 "/" mdk_restore_loop
    ; Clear the hidden attribute. attrib ships with Windows; a failure
    ; (folder deleted since) is harmless and skipped.
    ExecWait '"$SYSDIR\attrib.exe" -h "$R1"'
    Goto mdk_restore_loop
  mdk_restore_close:
    FileClose $R0
    Delete "$APPDATA\muraldesk\hidden-folders.txt"
  mdk_restore_done:
  Pop $R3
  Pop $R2
  Pop $R1
  Pop $R0
!macroend
