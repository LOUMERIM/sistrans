// Ambiente de PRODUÇÃO (usado no build do container).
// A API é servida na mesma origem do front, atrás do nginx, que faz
// reverse-proxy de /api para o backend — por isso a URL é relativa.
export const environment = {
  production: true,
  apiUrl: '/api'
};
