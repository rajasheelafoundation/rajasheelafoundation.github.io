// Rajasheela Foundation - National Rajasheela Seva Ratna Awards 2027
// Replace with your deployed Google Apps Script Web App URL (ends with /exec)
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwBvuo-O77q5Gko_3QFQumpX9QPCDqKbM3kET0weN-uwn4c1juNdTOpK5q75k6xAIeE/exec';

// Mobile menu toggle
const menuToggle = document.getElementById('menuToggle');
const navLinks = document.getElementById('navLinks');

if (menuToggle && navLinks) {
  menuToggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
  });

  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// Submission overlay helpers
const overlay = document.getElementById('submissionOverlay');
const overlayTitle = document.getElementById('submissionTitle');
const overlayMessage = document.getElementById('submissionMessage');
const overlayClose = document.getElementById('submissionClose');

function showOverlay(title, message, canClose = false) {
  if (!overlay) return;
  if (overlayTitle) overlayTitle.textContent = title;
  if (overlayMessage) overlayMessage.textContent = message;
  if (overlayClose) overlayClose.hidden = !canClose;
  overlay.classList.add('active');
}

function hideOverlay() {
  if (!overlay) return;
  overlay.classList.remove('active');
}

if (overlayClose) {
  overlayClose.addEventListener('click', hideOverlay);
}

// Convert file input to base64 payload
function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve({ name: '', data: '' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve({ name: file.name, data: base64 });
    };
    reader.onerror = () => reject(new Error('Could not read file: ' + file.name));
    reader.readAsDataURL(file);
  });
}

// Generate Application ID in RF2027-XXXXXX format
function generateApplicationId() {
  const num = Math.floor(100000 + Math.random() * 900000);
  return 'RF2027-' + num;
}

// Create Razorpay order from Apps Script backend
async function createOrderOnServer(applicationId) {
  const url =
    GOOGLE_SCRIPT_URL +
    '?action=createOrder&applicationId=' +
    encodeURIComponent(applicationId || 'RF2027_ORDER') +
    '&_t=' +
    Date.now();

  const res = await fetch(url, { method: 'GET' });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    throw new Error('Unexpected response from server: ' + text.slice(0, 120));
  }
  if (!res.ok || data.status !== 'ok' || !data.orderId) {
    throw new Error(data.error?.description || data.message || 'Failed to create payment order.');
  }
  return data;
}

// Send verified Razorpay payment details back to Apps Script to reconcile sheet
async function verifyPaymentOnServer(payload) {
  const formBody = new URLSearchParams(payload);
  const res = await fetch(GOOGLE_SCRIPT_URL, {
    method: 'POST',
    body: formBody
  });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch (_) {
    return { status: 'submitted' };
  }
}

// Open Razorpay Checkout modal
function openRazorpayCheckout({ orderData, applicationId, phone, prefillName = '', prefillEmail = '', statusEl }) {
  if (typeof window.Razorpay !== 'function') {
    const msg = 'Razorpay checkout script failed to load. Please check your internet connection and refresh.';
    if (statusEl) statusEl.textContent = msg;
    showOverlay('Payment Unavailable', msg, true);
    return;
  }

  const options = {
    key: orderData.keyId || 'rzp_test_U94V0KbjUTRN9z',
    amount: orderData.amount || 299900,
    currency: 'INR',
    name: 'Rajasheela Foundation',
    description: 'National Rajasheela Seva Ratna Awards 2027 - Registration Fee',
    order_id: orderData.orderId,
    prefill: {
      name: prefillName,
      email: prefillEmail,
      contact: phone
    },
    notes: {
      application_id: applicationId,
      registration_no: '552/26'
    },
    theme: {
      color: '#0B1F3A'
    },
    handler: async function (response) {
      showOverlay(
        'Verifying Payment...',
        'Confirming your ₹2,999 payment and updating Application ID ' + applicationId + '.',
        false
      );
      try {
        await verifyPaymentOnServer({
          action: 'verifyPayment',
          applicationId: applicationId,
          phone: phone,
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature
        });
        if (statusEl) {
          statusEl.textContent =
            'Payment successful! Payment ID: ' + response.razorpay_payment_id + ' (Application ID: ' + applicationId + ')';
        }
        showOverlay(
          'Payment Successful',
          'Your ₹2,999 registration fee is confirmed. Payment ID: ' +
            response.razorpay_payment_id +
            ' | Application ID: ' +
            applicationId,
          true
        );
      } catch (err) {
        if (statusEl) {
          statusEl.textContent =
            'Payment received (' + response.razorpay_payment_id + '), please quote this ID when contacting support.';
        }
        showOverlay(
          'Payment Recorded',
          'Payment ID ' +
            response.razorpay_payment_id +
            ' was captured. If your sheet status does not refresh immediately, share this Payment ID with Rajasheela Foundation.',
          true
        );
      }
    },
    modal: {
      ondismiss: function () {
        if (statusEl) {
          statusEl.textContent = 'Payment popup closed before completion. You can try again anytime.';
        }
        hideOverlay();
      }
    }
  };

  hideOverlay();
  const rzp = new window.Razorpay(options);
  rzp.on('payment.failed', function (resp) {
    const reason = resp?.error?.description || 'Payment could not be completed.';
    if (statusEl) statusEl.textContent = 'Payment failed: ' + reason;
    showOverlay('Payment Failed', reason, true);
  });
  rzp.open();
}

// Nomination Form Handler (#applyForm)
const applyForm = document.getElementById('applyForm');
const formStatus = document.getElementById('formStatus');

if (applyForm) {
  applyForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (formStatus) formStatus.textContent = '';

    const fd = new FormData(applyForm);
    const fullName = String(fd.get('fullName') || '').trim();
    const fatherName = String(fd.get('fatherName') || '').trim();
    const phone = String(fd.get('phone') || '').trim();
    const email = String(fd.get('email') || '').trim();
    const age = String(fd.get('age') || '').trim();
    const occupation = String(fd.get('occupation') || '').trim();
    const service = String(fd.get('service') || '').trim();
    const achievements = String(fd.get('achievements') || '').trim();
    const address = String(fd.get('address') || '').trim();
    const agreed = applyForm.querySelector('input[name="agree"]')?.checked;

    if (!agreed) {
      if (formStatus) formStatus.textContent = 'Please check the declaration box before submitting.';
      return;
    }

    const applicationId = generateApplicationId();
    const payAppIdInput = document.getElementById('payApplicationId');
    const payPhoneInput = document.getElementById('payPhone');
    if (payAppIdInput) payAppIdInput.value = applicationId;
    if (payPhoneInput) payPhoneInput.value = phone;

    try {
      showOverlay('Submitting Application...', 'Uploading documents and saving your nomination...', false);

      const [pdf1, pdf2, pdf3] = await Promise.all([
        readFileAsBase64(fd.get('pdf1')),
        readFileAsBase64(fd.get('pdf2')),
        readFileAsBase64(fd.get('pdf3'))
      ]);

      const payload = new URLSearchParams({
        action: 'register',
        applicationId,
        fullName,
        fatherName,
        phone,
        email,
        age,
        occupation,
        service,
        achievements,
        address,
        pdf1Name: pdf1.name,
        pdf1Data: pdf1.data,
        pdf2Name: pdf2.name,
        pdf2Data: pdf2.data,
        pdf3Name: pdf3.name,
        pdf3Data: pdf3.data
      });

      await fetch(GOOGLE_SCRIPT_URL, {
        method: 'POST',
        body: payload
      });

      showOverlay('Preparing Payment...', 'Creating your Razorpay order for ₹2,999...', false);
      const orderData = await createOrderOnServer(applicationId);

      openRazorpayCheckout({
        orderData,
        applicationId,
        phone,
        prefillName: fullName,
        prefillEmail: email,
        statusEl: formStatus
      });
    } catch (err) {
      hideOverlay();
      if (formStatus) formStatus.textContent = 'Error: ' + (err.message || 'Submission failed.');
    }
  });
}

// Direct Fee Payment Form Handler (#paymentForm)
const paymentForm = document.getElementById('paymentForm');
const paymentStatus = document.getElementById('paymentStatus');

if (paymentForm) {
  paymentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (paymentStatus) paymentStatus.textContent = '';

    const fd = new FormData(paymentForm);
    const applicationId = String(fd.get('applicationId') || '').trim().toUpperCase();
    const phone = String(fd.get('phone') || '').trim();

    if (!applicationId || !phone) {
      if (paymentStatus) paymentStatus.textContent = 'Please enter both Application ID and Mobile Number.';
      return;
    }

    try {
      showOverlay('Connecting to Razorpay...', 'Preparing your ₹2,999 registration fee checkout...', false);
      const orderData = await createOrderOnServer(applicationId);

      openRazorpayCheckout({
        orderData,
        applicationId,
        phone,
        statusEl: paymentStatus
      });
    } catch (err) {
      hideOverlay();
      if (paymentStatus) paymentStatus.textContent = 'Error: ' + (err.message || 'Could not start payment.');
    }
  });
}
