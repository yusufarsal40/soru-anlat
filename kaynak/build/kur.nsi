Unicode true
!include "MUI2.nsh"
Name "Soru Anlatıcı"
OutFile "/home/claude/app/cikti/Soru-Anlatici-Windows-Kurulum.exe"
InstallDir "$LOCALAPPDATA\Programs\Soru Anlatici"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "/home/claude/app/build/icon.ico"
!define MUI_UNICON "/home/claude/app/build/icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Soru Anlatici.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Soru Anlatıcı'yı aç"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Turkish"
!define K "Software\Microsoft\Windows\CurrentVersion\Uninstall\SoruAnlatici"
Section
SetOutPath "$INSTDIR"
File /r "/home/claude/app/cikti/win/win-unpacked/*"
File "/home/claude/app/build/icon.ico"
WriteUninstaller "$INSTDIR\Kaldir.exe"
CreateShortcut "$DESKTOP\Soru Anlatıcı.lnk" "$INSTDIR\Soru Anlatici.exe" "" "$INSTDIR\icon.ico"
CreateShortcut "$SMPROGRAMS\Soru Anlatıcı.lnk" "$INSTDIR\Soru Anlatici.exe" "" "$INSTDIR\icon.ico"
WriteRegStr HKCU "${K}" "DisplayName" "Soru Anlatıcı"
WriteRegStr HKCU "${K}" "DisplayIcon" "$INSTDIR\icon.ico"
WriteRegStr HKCU "${K}" "UninstallString" '"$INSTDIR\Kaldir.exe"'
WriteRegDWORD HKCU "${K}" "NoModify" 1
SectionEnd
Section "Uninstall"
RMDir /r "$INSTDIR\resources"
RMDir /r "$INSTDIR\locales"
Delete "$INSTDIR\*.*"
RMDir "$INSTDIR"
Delete "$DESKTOP\Soru Anlatıcı.lnk"
Delete "$SMPROGRAMS\Soru Anlatıcı.lnk"
DeleteRegKey HKCU "${K}"
SectionEnd
