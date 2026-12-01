const express = require('express');
const { ValidationError } = require('sequelize');
const { ContactMessage } = require('../database');

const router = express.Router();

const TEAM = [
  { name: 'Álvaro Sánchez Mateos', email: 'alvaro.sanchezmateos@proyectic.es' },
  { name: 'Íñigo González Gámez', email: 'inigo.gonzalezgamez@proyectic.es' },
  { name: 'Adriana Ramírez Medina', email: 'adriana.ramirezmedina@proyectic.es' },
  { name: 'Vega Yebra Hernández', email: 'vega.yebrahernandez@proyectic.es' },
];

function renderContact(req, res, status, error = null, values = {}) {
  const success = req.session.flash || null;
  delete req.session.flash;
  res.status(status).render('contact', { title: 'Contacto', success, error, values });
}

router.get('/', (req, res) => {
  res.render('index', { title: 'Inicio' });
});

router.get('/sobre-nosotros', (req, res) => {
  res.render('about', { title: 'Sobre nosotros', team: TEAM });
});

router.get('/contacto', (req, res) => {
  renderContact(req, res, 200);
});

router.post('/contacto', async (req, res) => {
  const values = {
    name: (req.body.name || '').trim(),
    email: (req.body.email || '').trim(),
    subject: (req.body.subject || '').trim(),
    message: (req.body.message || '').trim(),
  };

  if (!values.name || !values.email || !values.subject || !values.message) {
    return renderContact(req, res, 400, 'Rellena todos los campos', values);
  }

  try {
    await ContactMessage.create(values);
  } catch (err) {
    if (err instanceof ValidationError) {
      return renderContact(req, res, 400, 'El correo electrónico no es válido', values);
    }
    throw err;
  }

  req.session.flash = 'Mensaje enviado. Te responderemos lo antes posible.';
  res.redirect('/contacto');
});

module.exports = router;
