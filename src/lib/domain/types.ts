/** Datas sempre "YYYY-MM-DD". Valores sempre em centavos inteiros. */
export type ISODate = string;
export type BusinessType = "produto" | "servico";
export type TxType = "entrada" | "saida";

export const CATEGORIAS: Record<BusinessType, { entrada: string[]; saida: string[] }> = {
  produto: { entrada: ["Venda", "Outros"], saida: ["Mercadoria", "Custo fixo", "Ferramenta", "Outros"] },
  servico: { entrada: ["Serviço prestado", "Outros"], saida: ["Material", "Custo fixo", "Ferramenta", "Outros"] },
};
export const PAGAMENTOS = ["Pix", "Dinheiro", "Cartão", "Boleto", "Transferência"];

export interface Attachment { id: string; name: string; type: string; size: number }

export interface Transaction {
  id: string;
  type: TxType;
  amountCents: number;
  description: string;
  category: string;
  date: ISODate;
  payment: string;
  attachment?: Attachment | null;
  /** "fixedId:YYYY-MM-DD" quando é o pagamento de uma conta fixa. */
  occurrenceKey?: string | null;
  deleted?: boolean;
}

export type Frequency = "semanal" | "mensal" | "anual" | "personalizado";
export interface FixedCost {
  id: string;
  name: string;
  amountCents: number;
  frequency: Frequency;
  /** semanal: 0 (dom) a 6 (sáb) */
  weekday?: number;
  /** mensal, anual e personalizado (em meses) */
  day?: number;
  /** anual: 1 a 12 */
  month?: number;
  /** personalizado */
  every?: number;
  unit?: "dias" | "semanas" | "meses";
  /** personalizado em meses: meses escolhidos (1-12). Vazio = conta a partir do início. */
  months?: number[];
  startDate: ISODate;
  remind: boolean;
  active: boolean;
}
