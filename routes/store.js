
const { Router } = require('express');
const { models } = require('../models');
const passport = require('passport');
const router = Router();

const cartNotFound = 'Cart item not found';
//const stripe = require('stripe')('YOUR_STRIPE_SECRET_KEY');

// Middleware para proteger las rutas con Passport
const authenticateUser = passport.authenticate('local', { session: false });

const getCart = async (req, response) => {
  //console.log(req.user);
  const user = req.user;
  //const cartId = parseInt(req.params.id);
  console.log("userId:", user.id)
  console.log("cartId:", user.cartId)
  try {
    const cartUser = await models.Cart.findAll({
      where: {
        id: user.cartId
      },
      include: [models.Product]
    });
    response.status(200).json(cartUser[0].products);

  } catch (error) {
    console.error("Error getting Cart:", error);
    response.status(500).json({ error: "Internal server error" });
  }
};

const addProduct = async (request, response) => {
  console.log("entre a addProduct");
  console.log(request.storeId);
  const {
    name,
    description,
    price,
    brand,
    stock,
    category,
    imageurl
  } = request.body;
  try {  //check if the article is in the cart 
    const result = await models.Product.create(
      {
        name: name,
        description: description,
        price: price,
        brand: brand,
        stock: stock,
        soldCount: 0,
        category: category,
        imageurl: imageurl,
        storeId: request.storeId
      });
    if (result) {
      // Si se agrega correctamente, devolver el nuevo producto agregado
      const newProduct = await models.Product.findByPk(result.id);
      return response.status(200).json({
        success: true,
        message: 'Product added to cart successfully',
        product: newProduct
      });
    } else {
      response.status(400).json({ success: false, error: 'Failed to add product to cart' });
    }
  } catch (error) {
    console.error(error);
    response.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

const updateItem = async (request, response) => {
  const cartId = request.user.cartId;
  const { productId, quantity } = request.body;

  // Llama a la función que maneja la actualización del carrito
  const result = await updateCartItem(quantity, productId, cartId);

  // Manejo de la respuesta HTTP basado en el resultado de la actualización
  if (result.success) {
    return response.status(200).send(result.message);
  } else if (result.message === cartNotFound) {
    return response.status(404).json({ success: false, message: result.message });
  } else {
    return response.status(500).json({ success: false, error: result.error });
  }
  /*
    try {
      const result = await models.Cart_product.update({ quantity: quantity }, {
        where: {
          productId: productId,
          cartId: cartId
        }
      });
      response.status(200).send(`Cart_product updated  `);;
    } catch (error) {
      console.error(error);
      response.status(500).json({ success: false, error: 'Internal Server Error' });
    }
      */
};

async function updateCartItem(quantity, productId, cartId) {
  try {
    const result = await models.Cart_product.update({ quantity: quantity }, {
      where: {
        productId: productId,
        cartId: cartId
      }
    });
    if (result[0] === 0) {
      return { success: false, message: cartNotFound };
    }
    response.status(200).json({
      success: true, message: 'Product updated to cart successfully',
      products: { quantity: quantity, productId: productId, cartId: cartId }
    });
  } catch (error) {
    console.error(error);
    response.status(500).json({ success: false, error: 'Internal Server Error' });
  }
}

const deleteItem = async (request, response) => {
  const cartId = request.user.cartId;
  const productId = parseInt(request.params.id);
  console.log("entre a delete")
  console.log("productId " + productId);

  try {
    const result = await models.Cart_product.destroy({
      where: {
        cartId: cartId,
        productId: productId
      }
    });
    if (result) {
      response.status(200).json({
        success: true,
        message: `Product with ID ${productId} deleted from cart`,
        productId: productId
      });
    } else {
      response.status(404).json({
        success: false,
        message: `Product with ID ${productId} not found in cart`,
        productId: productId
      });
    }
  } catch (error) {
    console.error(error);
    response.status(500).json({ success: false, error: 'Internal Server Error' });
  }
};

// Middleware para proteger las rutas
const jwt = require('jsonwebtoken');
const secretKey = process.env.SESSION_SECRET_TOKEN || 'yourSecretKey';

function isAuthenticated(req, res, next) {
  console.log('Cookies recibidas:', req.cookies); // Agrega esta línea para ver todas las cookies recibidas
  console.log("secretkey:" + secretKey)
  if (!req.cookies) {
    console.log("Cookies not found. Please login again.");
    return res.status(401).json({ success: false, message: 'Please login again' });
  }
  const token = req.cookies.session_token; // Obtén la cookie
  if (!token) {
    console.log("Token not found. Please login again.");
    return res.status(401).json({ success: false, message: 'Please login again' });
  }
  try {
    // Verifica el token
    const decoded = jwt.verify(token, secretKey);
    req.user = decoded; // Guarda los datos decodificados del usuario en `req.user`
    next();
  } catch (error) {
    console.error('Error verifying token:', error);
    res.status(401).json({ success: false, message: 'Invalid token. Please login again' });
  }
}

async function isStore(req, res, next) {
  const user = req.user;
  if (user.role != "store") {
    console.log("No store account found. Access is restricted.");
    return res.status(401).json({ success: false, message: 'No store account found. Access is restricted.' });
  }
  try {
    const store = await models.Stores.findOne({
      where: {
        userId: user.id
      }
    });
    req.storeId = store.id;
    console.log("storeId:" + store.id)
    next();
  } catch (error) {
    console.error("Error getting storeId:", error);
    response.status(401).json({ error: "Internal server error" });
  }
}
//router.get('/', isAuthenticated, getCart);

router.post('/', isAuthenticated, isStore, addProduct);
//router.put('/', isAuthenticated, updateItem);
//router.delete('/:id', isAuthenticated, deleteItem);





module.exports = router;