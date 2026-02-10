
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Instrument } from './types';
import type { TradeSignal, ChartData, TradeResult } from './types';
import { getTradeSignal } from './services/geminiService';
import Header from './components/Header';
import InstrumentTabs from './components/InstrumentTabs';
import Chart from './components/Chart';
import TradeAlertCard from './components/TradeAlertCard';
import { Loader2, AlertTriangle, Bell, BellRing, BellOff } from 'lucide-react';
import MainTabs from './components/MainTabs';
import TradingTimes from './components/TradingTimes';
import AskAI from './components/AskAI';
import Calls from './components/Calls';
import Results from './components/Results';
import { isIndianMarketOpen } from './utils/timeUtils';

type ActiveView = 'signal' | 'timing' | 'ask' | 'calls' | 'results';
export type Theme = 'light' | 'dark';

const App: React.FC = () => {
  const [instrument, setInstrument] = useState<Instrument>(Instrument.NIFTY);
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [tradeSignal, setTradeSignal] = useState<TradeSignal | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>('signal');
  const [isMonitoring, setIsMonitoring] = useState<boolean>(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  const [lastNotifiedSignal, setLastNotifiedSignal] = useState<TradeSignal | null>(null);
  const [tradeHistory, setTradeHistory] = useState<TradeResult[]>([]);
  const [isMarketOpen, setIsMarketOpen] = useState(isIndianMarketOpen());
  const monitoringIntervalRef = useRef<number | null>(null);
  
  const [theme, setTheme] = useState<Theme>(() => {
    const savedTheme = localStorage.getItem('theme') as Theme;
    if (savedTheme) {
      return savedTheme;
    }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }
     const interval = setInterval(() => {
      setIsMarketOpen(isIndianMarketOpen());
    }, 30000); // Check market status every 30 seconds

    return () => clearInterval(interval);
  }, []);

  const toggleTheme = () => {
    setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
  };

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const generateMockChartData = useCallback((basePrice: number) => {
    const data: ChartData[] = [];
    let currentPrice = basePrice;
    for (let i = 0; i < 50; i++) {
      const change = (Math.random() - 0.5) * (basePrice * 0.001);
      currentPrice += change;
      data.push({ time: `T-${50 - i}`, price: parseFloat(currentPrice.toFixed(2)) });
    }
    return data;
  }, []);

  useEffect(() => {
    if (activeView === 'signal') {
      const basePrice = instrument === Instrument.NIFTY ? 23500 : 51500;
      setChartData(generateMockChartData(basePrice));
      setTradeSignal(null);
      setError(null);
    }
  }, [instrument, generateMockChartData, activeView]);

  const processTradeSignal = (signal: TradeSignal) => {
    if (signal.action === 'BUY' || signal.action === 'SELL') {
      const newTrade: TradeResult = {
        ...signal,
        result: 'Pending',
        exitPrice: 0,
      };
      setTradeHistory(prev => [newTrade, ...prev]);

      setTimeout(() => {
        setTradeHistory(prevHistory => {
          return prevHistory.map(trade => {
            if (trade.entryPrice === signal.entryPrice && trade.result === 'Pending') {
              const isSuccess = Math.random() > 0.4; // 60% chance of success
              return {
                ...trade,
                result: isSuccess ? 'Success' : 'Failure',
                exitPrice: isSuccess ? signal.targetPrice : signal.stopLoss,
              };
            }
            return trade;
          });
        });
      }, 5000); // 5-second delay to simulate trade
    }
    setTradeSignal(signal);
  };

  const sendNotification = (signal: TradeSignal) => {
    const { action, instrument, strikePrice, optionType, entryPrice, stopLoss, targetPrice } = signal;
    const title = `StockX Trade Alert: ${action} ${instrument}!`;
    const body = `${strikePrice} ${optionType} @ ${entryPrice}\nSL: ${stopLoss} | TGT: ${targetPrice}`;

    new Notification(title, {
      body,
      icon: '/vite.svg',
    });
  };

  const checkForAlerts = useCallback(async () => {
    if (!isMarketOpen) {
      console.log("Market is closed. Skipping background alert check.");
      return;
    }

    const basePrice = instrument === Instrument.NIFTY ? 23500 : 51500;
    const newData = generateMockChartData(basePrice);
    
    try {
      const signal = await getTradeSignal(instrument, newData);
      
      if (signal.action === 'BUY' || signal.action === 'SELL') {
        const isNewSignal = !lastNotifiedSignal || 
                            lastNotifiedSignal.action !== signal.action ||
                            lastNotifiedSignal.strikePrice !== signal.strikePrice;
        
        if (isNewSignal) {
          sendNotification(signal);
          setLastNotifiedSignal(signal);
          processTradeSignal(signal);
          setChartData(newData);
        }
      }
    } catch (err) {
      console.error('Background analysis failed:', err);
    }
  }, [instrument, generateMockChartData, lastNotifiedSignal, isMarketOpen]);

  useEffect(() => {
    if (isMonitoring) {
      checkForAlerts(); // Run once immediately
      monitoringIntervalRef.current = window.setInterval(checkForAlerts, 60000); 
    } else {
      if (monitoringIntervalRef.current) {
        clearInterval(monitoringIntervalRef.current);
        monitoringIntervalRef.current = null;
      }
    }

    return () => {
      if (monitoringIntervalRef.current) {
        clearInterval(monitoringIntervalRef.current);
      }
    };
  }, [isMonitoring, checkForAlerts]);

  const handleToggleMonitoring = async () => {
    if (!('Notification' in window)) {
      alert('This browser does not support desktop notifications.');
      return;
    }

    if (notificationPermission === 'granted') {
      setIsMonitoring(!isMonitoring);
    } else if (notificationPermission !== 'denied') {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      if (permission === 'granted') {
        setIsMonitoring(true);
      }
    }
  };

  const handleAnalyze = async () => {
    setIsLoading(true);
    setError(null);
    setTradeSignal(null);

    try {
      const signal = await getTradeSignal(instrument, chartData);
      processTradeSignal(signal);
    } catch (err) {
      console.error(err);
      setError('Failed to get trading signal from AI. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const getAlertsButton = () => {
    if (notificationPermission === 'denied') {
      return (
        <button disabled className="w-full bg-red-400 text-black font-bold py-4 px-4 rounded-lg border-2 border-black flex items-center justify-center text-lg cursor-not-allowed opacity-70">
          <BellOff className="w-6 h-6 mr-3" />
          Alerts Blocked
        </button>
      );
    }

    if (isMonitoring) {
        const buttonText = isMarketOpen ? "Alerts Active" : "Paused (Market Closed)";
        const pulseClass = isMarketOpen ? "animate-pulse" : "";
        const bgColor = isMarketOpen ? "bg-green-400" : "bg-yellow-400";

      return (
        <button onClick={handleToggleMonitoring} className={`w-full ${bgColor} text-black font-bold py-4 px-4 rounded-lg border-2 border-black shadow-[4px_4px_0_0_#000] hover:shadow-[2px_2px_0_0_#000] active:shadow-none transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0.5 flex items-center justify-center text-lg`}>
          <BellRing className={`w-6 h-6 mr-3 ${pulseClass}`} />
          {buttonText}
        </button>
      );
    }

    return (
      <button onClick={handleToggleMonitoring} className="w-full bg-blue-500 text-white font-bold py-4 px-4 rounded-lg border-2 border-black shadow-[4px_4px_0_0_#000] hover:shadow-[2px_2px_0_0_#000] active:shadow-none transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0.5 flex items-center justify-center text-lg">
        <Bell className="w-6 h-6 mr-3" />
        Enable Alerts
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 font-sans flex flex-col transition-colors duration-300">
      <Header theme={theme} toggleTheme={toggleTheme} isMarketOpen={isMarketOpen} />
      <main className="flex-grow container mx-auto p-4 flex flex-col">
        <MainTabs activeView={activeView} setActiveView={setActiveView} />

        {activeView === 'signal' && (
          <>
            <InstrumentTabs currentInstrument={instrument} setInstrument={setInstrument} />
            
            <div className="mt-4 flex-grow">
              <Chart data={chartData} instrument={instrument} theme={theme} />
            </div>

            <div className="mt-4">
              {isLoading && (
                <div className="flex flex-col items-center justify-center p-8 rounded-lg bg-white dark:bg-gray-800 border-2 border-black dark:border-gray-700 text-center">
                  <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
                  <p className="text-lg font-semibold text-black dark:text-white">AI is analyzing the market...</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Please wait a moment.</p>
                </div>
              )}
              {error && (
                <div className="flex items-center justify-center p-4 rounded-lg bg-red-100 dark:bg-red-900/20 border-2 border-black dark:border-red-500/50 text-red-800 dark:text-red-300">
                  <AlertTriangle className="w-6 h-6 mr-3" />
                  <p className="font-semibold">{error}</p>
                </div>
              )}
              {tradeSignal && !isLoading && <TradeAlertCard signal={tradeSignal} />}
            </div>
          </>
        )}

        {activeView === 'timing' && (
          <div>
            <TradingTimes />
          </div>
        )}

        {activeView === 'ask' && (
          <div className="flex-grow flex flex-col">
            <AskAI />
          </div>
        )}
        
        {activeView === 'calls' && (
          <div>
            <Calls tradeHistory={tradeHistory} />
          </div>
        )}

        {activeView === 'results' && (
          <div>
            <Results tradeHistory={tradeHistory} />
          </div>
        )}

      </main>

      {activeView === 'signal' && (
        <footer className="sticky bottom-0 bg-gray-100/80 dark:bg-gray-900/80 backdrop-blur-sm p-4 border-t-2 border-black dark:border-gray-700">
          <div className="container mx-auto">
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {getAlertsButton()}
                <button
                  onClick={handleAnalyze}
                  disabled={isLoading}
                  className="w-full bg-yellow-400 text-black font-bold py-4 px-4 rounded-lg border-2 border-black dark:border-yellow-400 dark:shadow-[4px_4px_0_0_#ca8a04] shadow-[4px_4px_0_0_#000] hover:shadow-[2px_2px_0_0_#000] dark:hover:shadow-[2px_2px_0_0_#ca8a04] active:shadow-none transition-all duration-200 transform hover:-translate-y-0.5 active:translate-y-0.5 disabled:bg-gray-300 dark:disabled:bg-gray-600 disabled:shadow-none disabled:cursor-not-allowed flex items-center justify-center text-lg"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-6 h-6 mr-3 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    'Get Trade Signal'
                  )}
                </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};

export default App;
