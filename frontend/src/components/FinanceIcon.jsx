const paths = {
  overview: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  transactions: 'M4 7h15m-4-4 4 4-4 4 M20 17H5m4-4-4 4 4 4',
  wallet: 'M20 8V5a2 2 0 0 0-2-2H6a3 3 0 0 0 0 6h15v12H6a3 3 0 0 1-3-3V6 M21 13h-5v4h5',
  planning: 'M5 5h14v16H5z M8 3v4m8-4v4 M8 12h8m-8 4h5',
  reports: 'M4 3v17h17 M8 15v-4m5 4V6m5 9V9',
  categories: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M17 14v6m-3-3h6',
  shield: 'M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6z M8 12l3 3 5-6',
  plus: 'M12 5v14M5 12h14'
};
export default function FinanceIcon({ name }) {
  return <svg className="finance-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name] || paths.wallet} /></svg>;
}
