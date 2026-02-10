
export enum Instrument {
  NIFTY = 'NIFTY',
  BANKNIFTY = 'BANKNIFTY',
}

export interface TradeSignal {
  instrument: Instrument;
  action: 'BUY' | 'SELL' | 'HOLD';
  optionType: 'CE' | 'PE' | null;
  strikePrice: number | null;
  entryPrice: number;
  stopLoss: number;
  targetPrice: number;
  rationale: string;
  entryTime: string;
  exitTime: string;
}

export interface ChartData {
  time: string;
  price: number;
}

export interface TradingTime {
  day: string;
  timeSlots: string[];
  reason: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}

export interface TradeResult extends TradeSignal {
  result: 'Success' | 'Failure' | 'Pending';
  exitPrice: number;
}
