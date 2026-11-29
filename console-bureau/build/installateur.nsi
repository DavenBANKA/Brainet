; Installateur Windows de Yann Console (NSIS 3, Modern UI 2), construit sans Wine.
Unicode true
ManifestDPIAware true
SetCompressor /SOLID lzma
SetCompressorDictSize 64
RequestExecutionLevel user

!define NOM "Yann Console"
!define EDITEUR "Horyzons Group"
!define EXE "Yann Console.exe"
!define APPID "com.yann.console"
!define CLE_DESINST "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPID}"
!ifndef VERSION
  !define VERSION "1.0.0"
!endif
!ifndef SOURCE
  !define SOURCE "..\dist\win-unpacked"
!endif
!ifndef SORTIE
  !define SORTIE "..\dist\Yann-Console-Setup-${VERSION}.exe"
!endif

Name "${NOM}"
Caption "Installation de ${NOM} ${VERSION}"
BrandingText "${NOM} ${VERSION} · ${EDITEUR}"
OutFile "${SORTIE}"
InstallDir "$LOCALAPPDATA\Programs\${NOM}"
InstallDirRegKey HKCU "${CLE_DESINST}" "InstallLocation"
ShowInstDetails nevershow
ShowUninstDetails nevershow

VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=1036 "ProductName" "${NOM}"
VIAddVersionKey /LANG=1036 "CompanyName" "${EDITEUR}"
VIAddVersionKey /LANG=1036 "FileDescription" "Installation de ${NOM}"
VIAddVersionKey /LANG=1036 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1036 "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=1036 "LegalCopyright" "© 2026 ${EDITEUR}"

!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "FileFunc.nsh"
!include "x64.nsh"

!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_ABORTWARNING
!define MUI_ABORTWARNING_TEXT "Voulez-vous vraiment annuler l'installation de ${NOM} ?"
!define MUI_WELCOMEFINISHPAGE_BITMAP "installerSidebar.bmp"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "uninstallerSidebar.bmp"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_RIGHT
!define MUI_HEADERIMAGE_BITMAP "installerHeader.bmp"
!define MUI_HEADERIMAGE_UNBITMAP "installerHeader.bmp"
!define MUI_BGCOLOR "FFFFFF"

!define MUI_WELCOMEPAGE_TITLE "Bienvenue dans l'installation de ${NOM}"
!define MUI_WELCOMEPAGE_TEXT "Cet assistant installe la console d'administration de Yann sur cet ordinateur.$\r$\n$\r$\nModération, membres, signalements, statistiques et activité en temps réel, dans une application dédiée, rapide et sécurisée.$\r$\n$\r$\nFermez ${NOM} si elle est ouverte, puis cliquez sur Suivant."
!insertmacro MUI_PAGE_WELCOME
!define MUI_LICENSEPAGE_CHECKBOX
!insertmacro MUI_PAGE_LICENSE "licence.txt"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_TITLE "${NOM} est installée"
!define MUI_FINISHPAGE_TEXT "L'installation est terminée. Un raccourci a été ajouté au menu Démarrer.$\r$\n$\r$\nConnectez-vous avec votre compte administrateur pour commencer."
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Lancer ${NOM}"
!define MUI_FINISHPAGE_SHOWREADME ""
!define MUI_FINISHPAGE_SHOWREADME_TEXT "Créer un raccourci sur le Bureau"
!define MUI_FINISHPAGE_SHOWREADME_FUNCTION RaccourciBureau
!define MUI_FINISHPAGE_LINK "horyzonshq.tech"
!define MUI_FINISHPAGE_LINK_LOCATION "https://horyzonshq.tech"
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_WELCOME
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_UNPAGE_FINISH

!insertmacro MUI_LANGUAGE "French"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "${NOM} nécessite Windows 64 bits."
    Abort
  ${EndIf}
  ; Instance unique de l'installateur.
  System::Call 'kernel32::CreateMutex(p 0, i 0, t "YannConsoleSetup") p .r1 ?e'
  Pop $R0
  ${If} $R0 != 0
    MessageBox MB_ICONEXCLAMATION "L'installation de ${NOM} est déjà en cours."
    Abort
  ${EndIf}
FunctionEnd

Function RaccourciBureau
  CreateShortCut "$DESKTOP\${NOM}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0 SW_SHOWNORMAL "" "Console d'administration de Yann"
FunctionEnd

Section "Application" SecApp
  SectionIn RO
  ; Ferme une version ouverte avant de remplacer les fichiers.
  nsExec::Exec 'taskkill /F /IM "${EXE}" /T'
  Sleep 400
  SetOutPath "$INSTDIR"
  RMDir /r "$INSTDIR\resources"
  File /r "${SOURCE}\*.*"
  WriteUninstaller "$INSTDIR\Désinstaller ${NOM}.exe"

  CreateDirectory "$SMPROGRAMS\Yann"
  CreateShortCut "$SMPROGRAMS\Yann\${NOM}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0 SW_SHOWNORMAL "" "Console d'administration de Yann"

  WriteRegStr HKCU "${CLE_DESINST}" "DisplayName" "${NOM}"
  WriteRegStr HKCU "${CLE_DESINST}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${CLE_DESINST}" "Publisher" "${EDITEUR}"
  WriteRegStr HKCU "${CLE_DESINST}" "DisplayIcon" "$INSTDIR\${EXE},0"
  WriteRegStr HKCU "${CLE_DESINST}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${CLE_DESINST}" "URLInfoAbout" "https://horyzonshq.tech"
  WriteRegStr HKCU "${CLE_DESINST}" "UninstallString" '"$INSTDIR\Désinstaller ${NOM}.exe"'
  WriteRegStr HKCU "${CLE_DESINST}" "QuietUninstallString" '"$INSTDIR\Désinstaller ${NOM}.exe" /S'
  WriteRegDWORD HKCU "${CLE_DESINST}" "NoModify" 1
  WriteRegDWORD HKCU "${CLE_DESINST}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  IntFmt $0 "0x%08X" $0
  WriteRegDWORD HKCU "${CLE_DESINST}" "EstimatedSize" "$0"
SectionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /F /IM "${EXE}" /T'
  Sleep 400
  Delete "$DESKTOP\${NOM}.lnk"
  Delete "$SMPROGRAMS\Yann\${NOM}.lnk"
  RMDir "$SMPROGRAMS\Yann"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${CLE_DESINST}"
  IfSilent fin
  MessageBox MB_YESNO|MB_ICONQUESTION "Supprimer aussi vos préférences et votre session locale ?" /SD IDNO IDNO fin
    RMDir /r "$APPDATA\${NOM}"
  fin:
SectionEnd
