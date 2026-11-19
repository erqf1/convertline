; Windows: "Mit Convertline umwandeln" im Kontextmenü von Videos, Musik und Bildern.
; Standard-Apps und "Öffnen mit" fasst Convertline nie an.
; SHCTX = HKCU bei "Nur für mich" (Standard), HKLM nur bei "Für alle Benutzer".
;
; Desktop-Symbol: electron-builder legt es selbst nicht mehr an (createDesktopShortcut: false).
; Wir legen es nur bei der ersten Installation an. Bei Updates (auch über electron-updater mit
; --updated) bleibt es unangetastet: Es behält seinen Platz und kommt nach dem Löschen nicht wieder.
; Entfernt wird es nur beim echten Deinstallieren.
!define CONVERTLINE_VERB "shell\Convertline"

!macro convertlineAddVerb TYPE
  WriteRegStr SHCTX "Software\Classes\SystemFileAssociations\${TYPE}\${CONVERTLINE_VERB}" "" "$1"
  WriteRegStr SHCTX "Software\Classes\SystemFileAssociations\${TYPE}\${CONVERTLINE_VERB}" "Icon" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}",0'
  WriteRegStr SHCTX "Software\Classes\SystemFileAssociations\${TYPE}\${CONVERTLINE_VERB}" "MultiSelectModel" "Player"
  WriteRegStr SHCTX "Software\Classes\SystemFileAssociations\${TYPE}\${CONVERTLINE_VERB}\command" "" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" "%1"'
!macroend

!ifndef BUILD_UNINSTALLER
  Var clFirstInstall
  Var clHadDesktopLink

  ; Läuft in .onInit, also bevor die alte Version entfernt wird
  !macro customInit
    Push $0
    StrCpy $clFirstInstall "1"
    StrCpy $clHadDesktopLink "0"
    ReadRegStr $0 HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation
    ${If} $0 != ""
      StrCpy $clFirstInstall "0"
    ${EndIf}
    ReadRegStr $0 HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation
    ${If} $0 != ""
      StrCpy $clFirstInstall "0"
    ${EndIf}
    ${If} ${isUpdated}
      StrCpy $clFirstInstall "0"
    ${EndIf}
    ; Gab es das Symbol schon? (Nur für den Wechsel von 1.0.1 und älter, deren Deinstaller es löscht.)
    SetShellVarContext current
    ${If} ${FileExists} "$DESKTOP\${SHORTCUT_NAME}.lnk"
      StrCpy $clHadDesktopLink "1"
    ${EndIf}
    SetShellVarContext all
    ${If} ${FileExists} "$DESKTOP\${SHORTCUT_NAME}.lnk"
      StrCpy $clHadDesktopLink "1"
    ${EndIf}
    ${If} $installMode == "all"
      SetShellVarContext all
    ${Else}
      SetShellVarContext current
    ${EndIf}
    Pop $0
  !macroend
!endif

!macro convertlineDesktopLink
  CreateShortCut "$newDesktopLink" "$appExe" "" "$appExe" 0 "" "" "${APP_DESCRIPTION}"
  ClearErrors
  WinShell::SetLnkAUMI "$newDesktopLink" "${APP_ID}"
!macroend

!macro customInstall
  ${If} $clFirstInstall == "1"
    !insertmacro convertlineDesktopLink
  ${ElseIf} $clHadDesktopLink == "1"
  ${AndIfNot} ${FileExists} "$newDesktopLink"
    ; Der Deinstaller von 1.0.1 und älter hat es eben gelöscht: einmalig zurücklegen
    !insertmacro convertlineDesktopLink
  ${EndIf}

  Push $1
  StrCpy $1 "Convert with Convertline"
  ${If} $LANGUAGE == 1031
    StrCpy $1 "Mit Convertline umwandeln"
  ${EndIf}
  !insertmacro convertlineAddVerb "video"
  !insertmacro convertlineAddVerb "audio"
  !insertmacro convertlineAddVerb "image"
  Pop $1
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend

!macro customUnInstall
  ; Beim Update ruft der neue Installer den alten Deinstaller mit --updated auf: Symbol bleibt
  ${IfNot} ${isUpdated}
    WinShell::UninstShortcut "$oldDesktopLink"
    Delete "$oldDesktopLink"
  ${EndIf}
  DeleteRegKey SHCTX "Software\Classes\SystemFileAssociations\video\${CONVERTLINE_VERB}"
  DeleteRegKey SHCTX "Software\Classes\SystemFileAssociations\audio\${CONVERTLINE_VERB}"
  DeleteRegKey SHCTX "Software\Classes\SystemFileAssociations\image\${CONVERTLINE_VERB}"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
!macroend
