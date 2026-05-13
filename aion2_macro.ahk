; Aion 2 Macro - 1~5 숫자키 순환 연타
; F8       : 매크로 ON/OFF 토글
; Ctrl+Esc : 스크립트 종료

#Requires AutoHotkey v2.0
#SingleInstance Force
SendMode("Event")
SetKeyDelay(50, 50)

global Running := false
global Keys := ["1", "2", "3", "4", "5"]
global Idx := 1
global IntervalMs := 1000

F8::ToggleMacro()
^Esc::ExitApp()

ToggleMacro() {
    global Running, Idx
    Running := !Running
    if Running {
        Idx := 1
        SetTimer(SendNext, IntervalMs)
        ShowStatus("ON")
    } else {
        SetTimer(SendNext, 0)
        ShowStatus("OFF")
    }
}

SendNext() {
    global Idx, Keys
    Send(Keys[Idx])
    Idx := Mod(Idx, Keys.Length) + 1
}

ShowStatus(state) {
    ToolTip("Aion 2 Macro: " state)
    SetTimer(() => ToolTip(), -1500)
}
