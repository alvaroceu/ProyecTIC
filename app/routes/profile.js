const fs = require('fs/promises');
const path = require('path');
const express = require('express');
const bcrypt = require('bcrypt');
const multer = require('multer');
const { User } = require('../database');
const { MIN_PASSWORD_LENGTH, BCRYPT_COST } = require('../config/passwords');
const { uploadAvatar, AVATAR_DIR, MAX_AVATAR_SIZE_MB } = require('../config/upload');

const router = express.Router();

function renderProfile(req, res, status, error = null, values = {}, passwordOpen = false) {
  const success = req.session.flash || null;
  delete req.session.flash;
  res.status(status).render('profile', {
    title: 'Mi perfil',
    bodyClass: 'bg-alt',
    success,
    error,
    passwordOpen,
    values: { name: req.session.user.name, ...values },
    minPasswordLength: MIN_PASSWORD_LENGTH,
  });
}

function avatarErrorMessage(err) {
  if (err.code === 'LIMIT_FILE_SIZE') return `La foto no puede pesar más de ${MAX_AVATAR_SIZE_MB} MB`;
  if (err.code === 'INVALID_AVATAR_TYPE') return 'La foto tiene que ser una imagen JPG o PNG';
  if (err instanceof multer.MulterError) return 'No se ha podido subir la foto';
  return null;
}

async function removeAvatarFile(filename) {
  if (!filename) return;
  try {
    await fs.unlink(path.join(AVATAR_DIR, path.basename(filename)));
  } catch (err) {
    if (err.code !== 'ENOENT') console.error(err);
  }
}

async function setAvatar(req, filename) {
  const user = await User.findByPk(req.session.user.id);
  const previous = user.avatar;
  await user.update({ avatar: filename });
  req.session.user.avatar = filename;
  if (previous !== filename) await removeAvatarFile(previous);
}

router.get('/', (req, res) => {
  renderProfile(req, res, 200);
});

router.post('/', async (req, res) => {
  const name = (req.body.name || '').trim();
  const currentPassword = req.body.currentPassword || '';
  const newPassword = req.body.newPassword || '';
  const newPasswordConfirm = req.body.newPasswordConfirm || '';

  if (!name) {
    return renderProfile(req, res, 400, 'El nombre no puede estar vacío', { name });
  }

  const user = await User.findByPk(req.session.user.id);
  const changes = { name };

  if (newPassword || newPasswordConfirm) {
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      return renderProfile(req, res, 400, `La nueva contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`, { name }, true);
    }
    if (newPassword !== newPasswordConfirm) {
      return renderProfile(req, res, 400, 'Las contraseñas nuevas no coinciden', { name }, true);
    }
    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
      return renderProfile(req, res, 400, 'La contraseña actual no es correcta', { name }, true);
    }
    changes.passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST);
  }

  await user.update(changes);
  req.session.user.name = user.name;
  req.session.flash = 'Cambios guardados';
  res.redirect('/profile');
});

router.post('/avatar', (req, res, next) => {
  uploadAvatar(req, res, async (err) => {
    if (err) {
      const message = avatarErrorMessage(err);
      if (!message) return next(err);
      return renderProfile(req, res, 400, message);
    }
    if (!req.file) {
      return renderProfile(req, res, 400, 'Elige una foto para subir');
    }
    try {
      await setAvatar(req, req.file.filename);
    } catch (saveErr) {
      await removeAvatarFile(req.file.filename);
      return next(saveErr);
    }
    req.session.flash = 'Foto actualizada';
    res.redirect('/profile');
  });
});

router.post('/avatar/delete', async (req, res) => {
  await setAvatar(req, null);
  req.session.flash = 'Foto eliminada';
  res.redirect('/profile');
});

module.exports = router;
