# App do Motorista no Windows (debug com Android Studio)

Guia para rodar e **depurar** o app mobile (React Native + Expo) numa máquina
**Windows** usando o **Android Studio**. O app é Expo "managed": a pasta nativa
`android/` não é versionada — você a **gera** com um comando e abre no Android
Studio.

---

## 1. Pré-requisitos (uma vez)

- **Git** para Windows.
- **Node.js LTS** (20 ou 22) — https://nodejs.org (evite versões ímpares/beta).
- **Android Studio** — no instalador/SDK Manager, garanta:
  - **Android SDK** (API recente, ex.: 34/35) + **Android SDK Platform-Tools** (traz o `adb`);
  - um **AVD (emulador)** OU um celular Android físico com **Depuração USB**;
  - **JDK 17** (o Android Studio já traz um JBR compatível; use-o).
- Confirme no terminal (PowerShell): `node -v` (v20/v22) e `npm -v`.

> Não precisa instalar o SDK "à mão": o Android Studio gerencia tudo. O
> `local.properties` (com o caminho do SDK) é criado por ele ao abrir o projeto.

---

## 2. Preparar o projeto

No PowerShell, na pasta do app:

```powershell
cd caminho\do\repo\mobile
npm install                 # instala as dependências (node_modules não é versionado)
copy .env.example .env      # cria o .env
```

Edite o **`.env`** e ajuste `EXPO_PUBLIC_API_URL` para onde o backend responde:

| Onde o app roda            | EXPO_PUBLIC_API_URL                         |
|----------------------------|---------------------------------------------|
| **Emulador** do Android Studio | `http://10.0.2.2:8080`                  |
| **Celular físico** (mesma Wi-Fi) | `http://IP_DA_SUA_MAQUINA:8080` (ex. `http://192.168.0.10:8080`) |
| Homologação                | `https://homolog-sistrans.exemplo.com.br`             |
| Produção                   | `https://sistrans.exemplo.com.br`               |

> No emulador, `10.0.2.2` é o "localhost da máquina host" — use-o se o backend
> roda no próprio PC. `localhost` **não** funciona (aponta para o emulador).

---

## 3. Gerar o projeto nativo Android

```powershell
npx expo prebuild --platform android
```

Isso cria a pasta **`mobile\android`** (com `gradlew.bat`, `app\build.gradle`,
`AndroidManifest.xml`, etc.) a partir do `app.config.ts`. Rode de novo se mudar
permissões/plugins/versão do Expo.

---

## 4. Abrir e rodar no Android Studio

1. **Android Studio → Open** → selecione a pasta **`mobile\android`** (não a `mobile`).
2. Aguarde o **Gradle Sync** terminar (baixa dependências na 1ª vez).
3. Escolha o dispositivo no topo (um **AVD** ou o celular físico conectado).
4. Clique em **Run ▶** (ou **Debug 🐞** para breakpoints no código nativo).

O app **SisTran Motorista** instala e abre no dispositivo.

---

## 5. Depurar o código JavaScript (Metro)

O Android Studio depura a parte **nativa** (Java/Kotlin). O código do app é
**JavaScript/TypeScript**, servido pelo **Metro**. Deixe o Metro rodando num
terminal enquanto usa o app:

```powershell
npx expo start --dev-client
```

- Com o app aberto no dispositivo, ele conecta ao Metro e você tem **fast
  refresh** (salvar um arquivo reflete na hora).
- **Menu de dev** no app: agite o aparelho ou rode `adb shell input keyevent 82`
  → Reload, Debug JS, Performance monitor, etc.
- Depuração de JS moderna: use o **React Native DevTools** (abre pelo menu de dev)
  ou os logs no terminal do Metro.
- Se o app (emulador) não achar o Metro: `adb reverse tcp:8081 tcp:8081`.

---

## 6. Problemas comuns

| Sintoma | Causa / solução |
|---------|-----------------|
| Gradle Sync falha por "SDK location not found" | Abra via Android Studio (ele cria `android\local.properties`) ou defina `ANDROID_HOME`. |
| `adb` não é reconhecido | Instale "Android SDK Platform-Tools" e adicione `...\Android\Sdk\platform-tools` ao PATH. |
| App abre mas não carrega (tela de erro) | O Metro não está rodando ou inacessível: rode `npx expo start --dev-client` e `adb reverse tcp:8081 tcp:8081`. |
| Login falha / sem rede | `EXPO_PUBLIC_API_URL` errado. Emulador usa `10.0.2.2`; confirme que o backend está no ar. |
| Erro de versão do Node no Expo | Use Node LTS 20/22 (não 25/ímpar). |
| Build lenta na 1ª vez | Normal — o Gradle baixa dependências. As próximas são rápidas. |

---

## Resumo (TL;DR)

```powershell
cd mobile
npm install
copy .env.example .env      # ajuste EXPO_PUBLIC_API_URL=http://10.0.2.2:8080
npx expo prebuild --platform android
# Android Studio → Open → mobile\android → Run/Debug
# Em outro terminal: npx expo start --dev-client
```

Para o rastreamento GPS em segundo plano funcionar, o app precisa das permissões
já declaradas no `app.config.ts` (localização em background, foreground service,
RECEIVE_BOOT_COMPLETED) — o `prebuild` as aplica no `AndroidManifest`.
