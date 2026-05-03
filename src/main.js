import './style.css';
import App from './App';

const app = new App();

const button = document.getElementById('cta-button');
if (button) {
  button.addEventListener('click', () => {
    app.animateRobot();
    app.changeVersion(); // Also toggle theme to show off that feature
  });
}