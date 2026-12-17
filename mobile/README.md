# SisTran — App do Motorista (React Native / Expo)

Subprojeto **mobile** do SisTran: o aplicativo do **motorista**. Fala **apenas**
com a API do backend (`/api`) via **JWT** — os mesmos endpoints que o backend
Spring já expõe.

- **Stack:** React Native + **Expo (SDK 57, RN 0.86, React 19)**, TypeScript.
- **Plataforma:** Android-first (frota da organização). iOS exigiria macOS + Xcode.
- **O que o motorista faz no app:**
  - **Viagens** — vê as viagens atribuídas, **inicia** e **conclui** (com KM do odômetro).
  - **Chat** — conversa com o setor de transporte, por viagem.
  - **Ocorrências** — registra e acompanha ocorrências/incidentes da rota.
  - **Rastreamento GPS em segundo plano** — **automático**: liga sozinho ao
    iniciar uma viagem e encerra ao concluí-la (sem botão manual).

A UI segue o mesmo padrão do web: **abas inferiores** `Viagens · Chat · Ocorrências · Sair`.

---

## Login

O motorista entra com o **e-mail cadastrado** (motoristas podem ser externos à
instituição, então usam o e-mail deles, sem completar domínio). No **1º acesso**
a senha vem vazia → o app leva à tela de definição de senha.

> Internamente o backend mantém o **documento de cadastro** como identidade (subject
> do JWT); a mudança foi só na credencial de login (de título → e-mail).

---

## Rodar em desenvolvimento

> 🪟 **No Windows com Android Studio?** Siga o **[`WINDOWS.md`](./WINDOWS.md)** —
> passo a passo de `npm install` → `expo prebuild` → abrir `android/` no Android
> Studio e depurar.


> **Node:** use **Node 22 LTS**. Nesta máquina ele foi instalado via
> `brew install node@22` (keg-only), então coloque-o no PATH antes dos comandos:
> ```bash
> export PATH="/home/linuxbrew/.linuxbrew/opt/node@22/bin:$PATH"   # node -v → v22
> ```

O projeto **já está gerado e com as dependências instaladas** (`node_modules/`
presente). Fluxo do dia a dia:

```bash
cd mobile
cp .env.example .env          # se ainda não existir; ajuste EXPO_PUBLIC_API_URL
npx expo start --dev-client   # sobe o Metro; abra o app dev-client no aparelho
```

- O **GPS em segundo plano usa módulo nativo**, então **não roda no Expo Go** —
  é preciso um **dev build** (app dev-client próprio). Como gerar/instalar o APK
  do dev-client está em **[`DEV-BUILD.md`](./DEV-BUILD.md)** (build na nuvem via
  EAS + instalação por USB/adb).
- Depois de instalado o dev-client, o dia a dia é só `expo start --dev-client` —
  mudanças no código JS/TS entram na hora (fast refresh). Só um **novo build**
  quando mexer em algo nativo (permissões, plugins, módulos nativos).

### Configurar a API (`.env`)

`EXPO_PUBLIC_API_URL` aponta para o backend (o app fala com `/api` por baixo):

| Onde você roda o app        | Valor                                            |
|-----------------------------|--------------------------------------------------|
| Emulador Android            | `http://10.0.2.2:8080`                           |
| Celular físico (mesma LAN)  | `http://SEU_IP_LOCAL:8080` (ex. `http://192.168.0.10:8080`) |
| Produção                    | `https://sistrans.exemplo.com.br`                 |

> `localhost` **não** funciona no aparelho (aponta para o próprio celular). Use
> `10.0.2.2` (emulador) ou o **IP da máquina na LAN** (celular físico). O app é
> nativo, então **não há CORS** — basta o backend estar acessível nesse endereço.

---

## Estrutura

```
mobile/
├─ App.tsx                     # providers + navegação; registra a task de GPS
├─ app.config.ts               # config Expo: permissões, plugins, projectId (EAS)
├─ eas.json                    # perfis de build EAS (development/preview/production)
├─ .env.example                # variáveis EXPO_PUBLIC_* (API_URL, intervalos de GPS)
└─ src/
   ├─ config/env.ts            # lê as variáveis EXPO_PUBLIC_*
   ├─ theme.ts                 # cores/rótulos padronizados (alinhado ao web)
   ├─ types/api.ts             # tipos espelhando os DTOs do backend
   ├─ api/
   │  ├─ client.ts             # axios + interceptor JWT + tratamento de 401
   │  ├─ auth.api.ts           # POST /auth/login, PATCH /auth/motorista/senha
   │  ├─ tarefas.api.ts        # /tarefas/minhas, /iniciar, /concluir
   │  ├─ chat.api.ts           # /chat/minhas-conversas, /chat/tarefas/{id}/mensagens
   │  └─ ocorrencias.api.ts    # /ocorrencias/minhas, POST /ocorrencias
   ├─ auth/
   │  ├─ token.ts              # JWT no SecureStore (Keystore/Keychain)
   │  └─ AuthContext.tsx       # sessão: login/logout/definir senha/reidratação
   ├─ tracking/tracking.ts     # GPS em background → POST /api/rastreamento/ping
   ├─ components/AppHeader.tsx  # cabeçalho (marca + usuário), comum às abas
   ├─ navigation/
   │  ├─ RootNavigator.tsx     # login ↔ 1º acesso ↔ app (abas) + telas de detalhe
   │  └─ MainTabs.tsx          # abas: Viagens · Chat · Ocorrências · Sair
   └─ screens/
      ├─ LoginScreen.tsx           # login por e-mail
      ├─ DefinirSenhaScreen.tsx    # 1º acesso: define a senha
      ├─ MinhasViagensScreen.tsx   # aba Viagens (lista)
      ├─ ViagemDetalheScreen.tsx   # iniciar/concluir + liga/desliga o GPS
      ├─ ConversasScreen.tsx       # aba Chat (lista de conversas)
      ├─ ConversaScreen.tsx        # conversa (mensagens + envio)
      ├─ OcorrenciasScreen.tsx     # aba Ocorrências (lista + botão "＋")
      └─ NovaOcorrenciaScreen.tsx  # registrar ocorrência
```

---

## Endpoints usados

| Área | Endpoint | Uso no app |
|------|----------|-----------|
| Auth | `POST /api/auth/login` | login (e-mail + senha) |
| Auth | `PATCH /api/auth/motorista/senha` | 1º acesso: define a senha |
| Viagens | `GET /api/tarefas/minhas` | lista de viagens |
| Viagens | `PATCH /api/tarefas/{id}/iniciar` \| `/concluir` | iniciar / concluir |
| Rastreamento | `POST /api/rastreamento/ping` | envia GPS em background |
| Chat | `GET /api/chat/minhas-conversas` | conversas |
| Chat | `GET`/`POST` `/api/chat/tarefas/{id}/mensagens` | ler / enviar mensagens |
| Ocorrências | `GET /api/ocorrencias/minhas` | lista |
| Ocorrências | `POST /api/ocorrencias` | registrar |

---

## Rastreamento em segundo plano

- Usa **`expo-location` + `expo-task-manager`** (foreground service no Android).
- É **automático e amarrado ao ciclo da viagem**: começa ao iniciar a viagem
  (e retoma ao abrir uma viagem já `EM_ANDAMENTO`), e para ao concluir.
- O app envia cada posição ao **backend** (`POST /api/rastreamento/ping`), que
  repassa ao **Traccar** (protocolo OsmAnd, porta 5055) com a identidade do
  motorista logado — o app nunca fala direto com o Traccar.
- **Permissões (Android):** exige `ACCESS_BACKGROUND_LOCATION`,
  `FOREGROUND_SERVICE(_LOCATION)`, `WAKE_LOCK` e **`RECEIVE_BOOT_COMPLETED`**
  (esta última é obrigatória para o task-manager agendar o job de background —
  sem ela o app crasha ao receber a 1ª posição). Já declaradas em `app.config.ts`.
- No **1º ping**, se o motorista ainda não tem device no Traccar, o backend
  auto-provisiona um (`mot-{id}`).

---

## Próximos passos sugeridos

- **Offline-first**: enfileirar viagens/pings em SQLite e sincronizar ao voltar
  o sinal (crítico em estradas sem cobertura).
- **Mapa da viagem** no app (a rota já é servida por `GET /api/rastreamento/viagem/{id}/rota`).
- **Confiabilidade de background** em produção: avaliar trocar `expo-location`
  por `react-native-background-geolocation` (transistorsoft).
- **Distribuição**: definir com a infra da organização (APK interno / MDM).

---

## Notas de repositório

- `node_modules/`, `.env`, `*.apk` e as pastas nativas `android/`/`ios/`
  (recriáveis com `expo prebuild`) estão no `.gitignore`. Versione
  `package.json` e `package-lock.json`.
