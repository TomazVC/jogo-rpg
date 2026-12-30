#!/usr/bin/env bash
# Liga um emulador nas máquinas do GitHub e deixa pronto para o teste.
set -euo pipefail
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules
sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm
export ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p "$ANDROID_AVD_HOME"
IMAGEM='system-images;android-35;google_apis;x86_64'
FERRAMENTAS="$ANDROID_HOME/cmdline-tools/latest/bin"
"$FERRAMENTAS/sdkmanager" --install emulator platform-tools "$IMAGEM" > /dev/null
echo no | "$FERRAMENTAS/avdmanager" create avd -n teste -k "$IMAGEM" -d pixel_6 --force
nohup "$ANDROID_HOME/emulator/emulator" -avd teste -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 4096 > emulador.log 2>&1 &
sleep 5; kill -0 $! || { sed "s/^/::error::/" emulador.log | tail -3; exit 1; }
timeout 420 "$ANDROID_HOME/platform-tools/adb" wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done'
