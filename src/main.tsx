import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import SportsExperience from './SportsExperience';
import './styles.css';
import './design-tune.css';
import './experience.css';
import './signup.css';
import './theme.css';

const showSignup = new URLSearchParams(location.search).get('signup') === '1';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>{showSignup ? <App /> : <SportsExperience />}</React.StrictMode>
);
