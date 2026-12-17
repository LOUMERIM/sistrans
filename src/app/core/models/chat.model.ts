import { StatusTarefa } from './tarefa.model';

export type RemetenteChat = 'ADMIN' | 'MOTORISTA';

/** Uma linha da lista de conversas — a viagem + prévia da última mensagem. */
export interface ConversaChat {
    tarefaId: number;
    motoristaId?: number;
    motoristaNome?: string;
    /** Só vem preenchido no detalhe da conversa aberta, nunca na listagem. */
    motoristaTelefone?: string;
    placaVeiculo?: string;
    descricaoOrigem: string;
    descricaoDestino: string;
    statusTarefa: StatusTarefa;
    dataAgendada?: string;
    ultimaMensagem?: string | null;
    ultimoRemetente?: RemetenteChat | null;
    ultimaMensagemEm?: string | null;
    naoLidas: number;
}

export interface MensagemChat {
    id: number;
    tarefaId: number;
    remetenteTipo: RemetenteChat;
    remetenteNome: string;
    conteudo: string;
    lida: boolean;
    /** Conteúdo tarjado por conter dado pessoal indevido — original não recuperável. */
    redigida: boolean;
    createdAt: string;
}