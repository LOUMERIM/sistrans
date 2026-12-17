/** Uma posição GPS de rastreamento (viagem), como o backend devolve. */
export interface Posicao {
    latitude: number;
    longitude: number;
    velocidadeKmh: number;
    momento: string;
}
