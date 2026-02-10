# StockX: AI-Powered Trading Assistant

**GitHub Repository:** [https://github.com/deepakpaws/PAWS_APP](https://github.com/deepakpaws/PAWS_APP)

## Description

StockX is an AI-powered web application that uses advanced chart strategies to provide daily trading alerts for Nifty and Bank Nifty futures and options. It delivers clear, actionable signals, including entry points, stop loss, and target exit points, to help traders make informed decisions.

## Features

-   **AI-Generated Trade Signals:** Get high-conviction BUY, SELL, or HOLD signals for NIFTY and BANKNIFTY.
-   **Detailed Rationale:** Understand the "why" behind each trade with AI-powered analysis.
-   **Live Market Status:** Always know if the Indian market is open for trading.
-   **Optimal Trading Times:** Discover the best times to trade each day of the week based on historical volatility patterns.
-   **Ask the AI Expert:** Chat with an AI trading expert to understand market concepts, chart patterns, and more.
-   **Real-time Alerts:** Enable desktop notifications for immediate trade alerts.
-   **Performance Tracking:** Review past calls and their results.
-   **Dark/Light Mode:** A beautiful, responsive interface that adapts to your preference.

## Getting Started

This is a client-side only application built with React and TypeScript. No local build step is required.

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/deepakpaws/PAWS_APP.git
    cd PAWS_APP
    ```
2.  **Set up your API Key:**
    The application requires a Google Gemini API key. You will need to set this up in your deployment environment. The application expects it to be available as `process.env.API_KEY`.

3.  **Run Locally:**
    You can serve the `index.html` file using a simple local server. For example, using Python:
    ```bash
    python -m http.server
    ```
    Or using a VS Code extension like "Live Server".

## Deployment

This application is configured for easy deployment on **Firebase Hosting**.

1.  **Initialize Firebase:**
    ```bash
    firebase init
    ```
    - Select `Hosting`.
    - Use an existing project or create a new one.
    - Set your public directory to **`.`** (a single dot).
    - Configure as a single-page app.

2.  **Deploy:**
    ```bash
    firebase deploy
    ```
