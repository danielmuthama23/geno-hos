import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import reportWebVitals from './reportWebVitals';
import './styles/index.css';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Performance measurement implementation options:

// Option 1: Log results to console (uncomment to use)
// reportWebVitals(console.log);

// Option 2: Send to analytics endpoint (replace with your endpoint)
// reportWebVitals(metric => {
//   const body = JSON.stringify(metric);
//   const url = 'https://example.com/analytics';
//   
//   // Use `navigator.sendBeacon()` if available, fallback to `fetch()`
//   if (navigator.sendBeacon) {
//     navigator.sendBeacon(url, body);
//   } else {
//     fetch(url, { body, method: 'POST', keepalive: true });
//   }
// });

// Option 3: Custom logging function
reportWebVitals(metric => {
  switch (metric.name) {
    case 'FCP':
      console.log('First Contentful Paint:', metric.value);
      break;
    case 'LCP':
      console.log('Largest Contentful Paint:', metric.value);
      break;
    case 'CLS':
      console.log('Cumulative Layout Shift:', metric.value);
      break;
    case 'FID':
      console.log('First Input Delay:', metric.value);
      break;
    case 'TTFB':
      console.log('Time to First Byte:', metric.value);
      break;
    default:
      console.log(metric);
  }
});