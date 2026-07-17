/**
 * Helper utility to send a silent Telegram notification to the cafe owners.
 *
 * @param {object} orderData - The complete details of the order.
 * @param {object} settings - Restaurant configuration settings.
 */
export const sendTelegramNotification = async (orderData, settings) => {
  const botToken = import.meta.env.VITE_TELEGRAM_BOT_TOKEN || settings?.telegramBotToken;
  const chatId = import.meta.env.VITE_TELEGRAM_CHAT_ID || settings?.telegramChatId;

  if (!botToken || !chatId) {
    console.warn("Telegram bot credentials not configured. Skipping notification.");
    return;
  }

  try {
    const formatPrice = (paise) => {
      return (paise / 100).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 0,
      });
    };

    const itemsText = orderData.items
      .map(
        (item) =>
          `• *${item.quantity}x ${item.name}*${item.variant ? ` (${item.variant})` : ""}${
            item.addOns && item.addOns.length > 0 ? ` [Add-ons: ${item.addOns.join(", ")}]` : ""
          }`
      )
      .join("\n");

    const deliveryAddressText =
      orderData.orderType === "delivery" && orderData.deliveryAddress
        ? `📍 *Delivery Address:*
👤 Name: ${orderData.deliveryAddress.name}
📞 Phone: ${orderData.deliveryAddress.phone}
🏠 Flat/House: ${orderData.deliveryAddress.flat}
🏢 Street: ${orderData.deliveryAddress.street}
🌆 City/Pincode: ${orderData.deliveryAddress.city} - ${orderData.deliveryAddress.pincode}
${orderData.deliveryAddress.landmark ? `🏢 Landmark: ${orderData.deliveryAddress.landmark}\n` : ""}`
        : "";

    const takeawayDetails =
      orderData.orderType === "takeaway" && orderData.pickupTime
        ? `🏃 *Takeaway Time:* ${orderData.pickupTime}\n`
        : "";

    const dineInDetails =
      orderData.orderType === "dineIn" && orderData.dineInGuests
        ? `🍽️ *Dine-In:* ${orderData.dineInGuests} Guests
📝 Special Notes: ${orderData.specialDineInRequest || "None"}\n`
        : "";

    const message = `🔔 *NEW ORDER RECEIVED!*
---------------------------------------------
🆔 *Order ID:* \`${orderData.orderId}\`
📅 *Date/Time:* ${new Date().toLocaleString("en-IN")}
📦 *Order Type:* ${
      orderData.orderType === "dineIn"
        ? "🍽️ Dine-In Pre-order"
        : orderData.orderType === "takeaway"
        ? "🏃 Takeaway"
        : "🛵 Delivery"
    }
---------------------------------------------
👤 *Customer Details:*
Name: ${orderData.customerName}
Phone: ${orderData.customerPhone}

${deliveryAddressText}${takeawayDetails}${dineInDetails}---------------------------------------------
🛒 *Items Ordered:*
${itemsText}
---------------------------------------------
💰 *Total Bill:* To be verified & confirmed via WhatsApp

💳 *Payment Method:* Cash on Delivery (COD)
⏳ *Status:* Pending Acceptance`;

    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: "Markdown",
      }),
    });
    console.log("Telegram notification successfully sent.");
  } catch (error) {
    console.error("Error sending Telegram notification:", error);
  }
};
