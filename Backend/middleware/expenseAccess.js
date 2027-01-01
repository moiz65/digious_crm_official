const { requireModule } = require('./permissions');

const builtIn = (user) => {
  const role = String(user?.role || '').trim().toLowerCase();
  const designation = String(user?.designation || '').trim().toLowerCase();
  return role === 'admin' || role === 'administration' || designation === 'operations manager';
};

module.exports = requireModule('expenses', builtIn);
