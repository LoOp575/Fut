# FUT - Trading Plan (Lightweight)

A lightweight, event-driven Trading Plan web application inspired by [NautilusTrader](https://github.com/nautechsystems/nautilus_trader).

## Features

- **Dashboard** - Overview of trading statistics (win rate, P&L, R:R)
- **Strategy Builder** - Create and manage trading strategies with entry/exit rules
- **Risk Management** - Position size calculator & risk rules enforcement
- **Trade Journal** - Log trades with emotion tracking and performance analysis
- **Pre-Trade Checklist** - 9-point checklist to ensure discipline before every trade

## Tech Stack

- Pure HTML5, CSS3, JavaScript (no framework dependencies)
- Dark theme with responsive design
- LocalStorage for data persistence
- Event-driven architecture (inspired by NautilusTrader)

## Getting Started

Simply open `index.html` in your browser. No build tools or server required.

## Concepts from NautilusTrader

| NautilusTrader | FUT (Lightweight) |
|---|---|
| Strategy class with on_start, on_bar | Strategy Builder with rules |
| Risk Engine | Risk Management + Position Calculator |
| Event-driven architecture | Custom events (AppState.emit) |
| Trade execution logging | Trade Journal with full details |
| Multi-asset support | Instrument field (any pair/asset) |
| Backtesting analysis | Win rate, P&L, R:R statistics |

## Export

Click the download button in the top bar to export all your data (strategies, trades, risk rules) as a JSON file.

## License

MIT