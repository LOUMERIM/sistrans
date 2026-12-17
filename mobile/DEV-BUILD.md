# Dev build (para testar o GPS em segundo plano)

O **Expo Go não roda location em background** — para testar o rastreamento de
verdade é preciso um **dev build** (um app nativo próprio, com os módulos
nativos incluídos). Neste ambiente (Bazzite, SO imutável, sem Android SDK), o
caminho mais simples é **compilar na nuvem com o EAS** e instalar o APK no
celular. Não precisa de Android SDK/Android Studio na sua máquina.

> **Node:** o projeto foi montado com **Node 22 LTS** (via `brew install node@22`,
> keg-only). Como o `node` do PATH ainda é o 25, rode os comandos abaixo com o
> Node 22 no PATH:
> ```bash
> export PATH="/home/linuxbrew/.linuxbrew/opt/node@22/bin:$PATH"
> ```
> (Confirme com `node -v` → deve mostrar v22.)

---

## 1–2. Projeto e API 

O projeto Expo já foi **gerado e instalado** em `mobile/` (SDK 57, RN 0.86):

- Dependências instaladas (navigation, axios, secure-store, location,
  task-manager, **dev-client**). `node_modules/` presente.
- `app.config.ts` com os plugins `expo-location` (background) e `expo-secure-store`.
- `.env` já criado apontando para `EXPO_PUBLIC_API_URL=http://192.168.0.10:8080`.
- Validado: `tsc --noEmit` sem erros e `expo-doctor` 21/21 checks OK.

> Só confira que o **celular está na mesma Wi-Fi** e alcança o backend: abra
> `http://192.168.0.10:8080` no navegador do celular antes de continuar. Se o IP
> mudar, ajuste `EXPO_PUBLIC_API_URL` no `mobile/.env`.

---

## 3. Compilar o dev build na nuvem (EAS)

```bash
export PATH="/home/linuxbrew/.linuxbrew/opt/node@22/bin:$PATH"
cd /var/home/Loumerim/Documentos/Códigos/sistrans/sistrans/mobile

npm install -g eas-cli                        # ou use: npx eas-cli@latest ...
eas login                                     # conta Expo (grátis; crie em expo.dev)
eas init                                       # cria o projeto no EAS (gera o projectId)
eas build --profile development --platform android
```

- A build roda na nuvem (~10–20 min na fila). Ao terminar, o EAS dá um **link
  do APK** (dev-client).
- **Instale o APK no moto g54**: abra o link no celular e baixe, ou use o QR.
  O Android vai pedir para permitir "instalar apps de fontes desconhecidas".

O perfil `development` já está no `eas.json` (`developmentClient: true`,
`distribution: internal`, saída **APK**).

---

## 4. Rodar e conectar

No PC, inicie o Metro em modo dev-client:

```bash
npx expo start --dev-client
```

Abra o **app dev-client** que você instalou (não o Expo Go), e conecte ao Metro
(escaneando o QR ou pelo IP/porta que o terminal mostra).

---

## 5. Testar o rastreamento em segundo plano

1. Faça login como motorista (ex.: Carlos, título `123456789012`, senha vazia no
   1º acesso → defina a senha).
2. Abra a viagem e toque **Iniciar viagem**.
3. Conceda a permissão de localização **"Permitir o tempo todo"** (Android 15
   exige isso explicitamente para background).
4. Deve aparecer a **notificação persistente** "SisTran — viagem em andamento"
   (foreground service). Com ela ativa, o SO mantém o GPS rodando.
5. **Bloqueie a tela / troque de app** e ande alguns metros. O app segue enviando
   `POST /api/rastreamento/ping` a cada ~15s / 30m.

### Como confirmar que os pings chegaram
- **Log do backend**: acompanhe o container do backend enquanto anda.
- **Tela "Rastreamento" (admin, web)**: a posição ao vivo do motorista deve
  aparecer/mover no mapa (vem do Traccar).
- **Traccar**: no 1º ping, o device `mot-{id}` do motorista é criado
  automaticamente; a posição fica na API `/api/positions`.

---

## Alternativa (build local, sem nuvem)

Se preferir não usar a nuvem, dá para `npx expo run:android`, mas aí precisa
instalar na máquina: **JDK 17**, **Android SDK/plataform-tools (adb)** e definir
`ANDROID_HOME`, além de um device via USB com depuração ativada. No Bazzite isso
é mais trabalhoso (SO imutável) — por isso o EAS é o recomendado para o 1º build.
Posso te guiar nesse caminho se quiser.
