// MongoDB initialization script
// This script creates the initial database and user for the amoxt project.
// It is intended to be used with Docker's /docker-entrypoint-initdb.d mechanism.

const user = process.env.MONGODB_USER || 'admin';
const password = process.env.MONGODB_PASSWORD || 'password';
const database = process.env.MONGODB_DATABASE || 'amoxt';

db = db.getSiblingDB(database);
db.createUser({
  user: user,
  pwd: password,
  roles: [
    {
      role: 'readWrite',
      db: database,
    },
  ],
}); 