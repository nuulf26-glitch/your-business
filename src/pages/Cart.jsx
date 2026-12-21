import { translateStore, storeLanguage, storeDirection, storeLocale } from "../services/storefrontLocale";
import { readCart } from "../services/cartPolicy";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/cart.css";

function cartKey(item) { return `${item.productId}:${String(item.variantId || '')}`; }

function Cart() {
  const navigate = useNavigate();

  const [cart, setCart] = useState(() => readCart(localStorage));

  const [language] = useState(() => storeLanguage(cart[0]?.storeLanguage));
  const t = text => translateStore(language, text);
  const money = (amount, currency = cart[0]?.currency || "USD") =>
    new Intl.NumberFormat(storeLocale(language), {style:"currency",currency:/^[A-Z]{3}$/.test(currency) ? currency : "USD"}).format(amount);

  useEffect(() => {
    localStorage.setItem("businessCart", JSON.stringify(cart));
  }, [cart]);

  const subtotal = useMemo(() => {
    return cart.reduce((total, item) => {
      return total + Number(item.price) * Number(item.quantity);
    }, 0);
  }, [cart]);

  const totalItems = useMemo(() => {
    return cart.reduce((total, item) => {
      return total + Number(item.quantity);
    }, 0);
  }, [cart]);

  function updateQuantity(itemKey, newQuantity) {
    const row=cart.find(item=>cartKey(item)===itemKey);
    if (newQuantity < 1 || (row?.stock != null && Number(newQuantity) > Number(row.stock))) {
      return;
    }

    setCart((currentCart) =>
      currentCart.map((item) =>
        cartKey(item) === itemKey
          ? {
              ...item,
              quantity: newQuantity,
            }
          : item
      )
    );
  }

  function removeItem(itemKey) {
    setCart((currentCart) =>
      currentCart.filter((item) => cartKey(item) !== itemKey)
    );
  }

  function clearCart() {
    const confirmed = window.confirm(
      t("Are you sure you want to remove all items from your cart?")
    );

    if (!confirmed) {
      return;
    }

    setCart([]);
  }

  return (
    <div className="cart-page" lang={language} dir={storeDirection(language)}>
      <header className="cart-header">
        <button
          type="button"
          className="cart-logo"
          onClick={() => navigate("/")}
        >
          CYB
        </button>

        <button
          type="button"
          className="cart-continue-button"
          onClick={() => navigate(-1)}
        >
          {t("Continue shopping")}
        </button>
      </header>

      <main className="cart-main">
        <div className="cart-heading">
          <span>{t("Your order")}</span>
          <h1>{t("Shopping cart")}</h1>
          <p>
            {t("Review your items and quantities before continuing to checkout.")}
          </p>
        </div>

        {cart.length === 0 ? (
          <section className="cart-empty-state">
            <div className="cart-empty-icon">0</div>

            <h2>{t("Your cart is empty")}</h2>

            <p>
              {t("Add products from the store before continuing to checkout.")}
            </p>

            <button type="button" onClick={() => navigate(-1)}>
              {t("Continue shopping")}
            </button>
          </section>
        ) : (
          <div className="cart-layout">
            <section className="cart-items-card">
              <div className="cart-items-heading">
                <div>
                  <span>{t("Cart items")}</span>
                  <h2>{totalItems} {t("items")}</h2>
                </div>

                <button type="button" onClick={clearCart}>
                  {t("Clear cart")}
                </button>
              </div>

              <div className="cart-items-list">
                {cart.map((item) => (
                  <article className="cart-item" key={cartKey(item)}>
                    <div className="cart-item-image">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.name} />
                      ) : (
                        <span>
                          {item.name.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>

                    <div className="cart-item-content">
                      <div className="cart-item-title">
                        <div>
                          <span>{item.category || t("Product")}</span>
                          <h3>{item.name}</h3>
                          {item.variantName && <small>{item.variantName}</small>}
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(cartKey(item))}
                        >
                          {t("Remove")}
                        </button>
                      </div>

                      <div className="cart-item-bottom">
                        <div className="cart-quantity-control">
                          <button
                            type="button"
                            aria-label={t("Decrease quantity") + " — " + item.name}
                            onClick={() =>
                              updateQuantity(
                                cartKey(item),
                                item.quantity - 1
                              )
                            }
                          >
                            −
                          </button>

                          <span>{item.quantity}</span>

                          <button
                            type="button"
                            aria-label={t("Increase quantity") + " — " + item.name}
                            disabled={item.stock != null && item.quantity >= Number(item.stock)}
                            onClick={() =>
                              updateQuantity(
                                cartKey(item),
                                item.quantity + 1
                              )
                            }
                          >
                            +
                          </button>
                        </div>

                        <div className="cart-item-price">
                          <span>
                            {money(Number(item.price), item.currency)} {t("each")}
                          </span>

                          <strong>
                            {money(Number(item.price) * Number(item.quantity), item.currency)}
                          </strong>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <aside className="cart-summary-card">
              <div className="cart-summary-heading">
                <span>{t("Order summary")}</span>
                <h2>{t("Your total")}</h2>
              </div>

              <div className="cart-summary-row">
                <span>{t("Items")}</span>
                <strong>{totalItems}</strong>
              </div>

              <div className="cart-summary-row">
                <span>{t("Subtotal")}</span>
                <strong>{money(subtotal)}</strong>
              </div>

              <div className="cart-summary-row">
                <span>{t("Shipping")}</span>
                <strong>{t("Calculated at checkout")}</strong>
              </div>

              <div className="cart-summary-total">
                <span>{t("Total")}</span>
                <strong>{money(subtotal)}</strong>
              </div>

              <button
                type="button"
                className="cart-checkout-button"
                onClick={() => navigate("/checkout")}
              >
                {t("Continue to checkout")}
              </button>

              <button
                type="button"
                className="cart-shopping-button"
                onClick={() => navigate(-1)}
              >
                {t("Continue shopping")}
              </button>

              <p>
                {t("Taxes, shipping, and payment fees may be added during checkout.")}
              </p>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}

export default Cart;