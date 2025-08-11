const { v4: uuidv4 } = require('uuid');

const getStoresModel = (sequelize, { DataTypes }) => {
  const Stores = sequelize.define('stores', {
    id: {
      type: DataTypes.STRING,
      allowNull:false,
      primaryKey: true,
      defaultValue: () => uuidv4(),
    },
    storeName: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    userId: {
      type: DataTypes.STRING,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
    }
  });

  Stores.associate = (models) => {
    Stores.belongsTo(models.Users, { foreignKey: 'userId', as: 'owner' });
    Stores.hasMany(models.Product, { foreignKey: 'storeId', onDelete: 'CASCADE' });
  };

  return Stores;
};

module.exports = getStoresModel;