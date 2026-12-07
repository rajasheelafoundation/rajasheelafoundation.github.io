// RAJASHEELA FOUNDATION (Reg No 552/26) - Interactive Scripts + Razorpay Gateway

const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyxby15IsLw-OKbHcDmwQv4QsOB7y7b9T3THirGxjBayiyfKd_jZW5D_fHkxYbJ2n3O/exec';

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve('');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

let lastSubmittedApplication = null;

function triggerPdfBlobDownload(doc, filename) {
  try {
    const blob = doc.output('blob');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 5000);
    return true;
  } catch (e) {
    try {
      doc.save(filename);
      return true;
    } catch (e2) {
      return false;
    }
  }
}

function downloadApplicationPDF(refId, details) {
  const jsPDFClass = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
  if (!jsPDFClass) {
    alert('PDF library is still loading. Please check your internet connection and tap "Download Application PDF" again.');
    return false;
  }
  const doc = new jsPDFClass();
  let y = 20;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("RAJASHEELA FOUNDATION", 105, y, { align: "center" });
  y += 7;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Reg No: 552/26 | Registration Application Receipt", 105, y, { align: "center" });
  y += 10;
  doc.line(15, y, 195, y);
  y += 10;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(`Application ID: ${refId}`, 15, y);
  doc.setFont("helvetica", "normal");
  doc.text(`Date: ${new Date().toLocaleDateString("en-IN")}`, 195, y, { align: "right" });
  y += 12;

  const getVal = (key) => (typeof details.get === 'function' ? details.get(key) : details[key]);

  const fields = [
    ["Full Name", getVal("fullName")],
    ["Father's Name", getVal("fatherName")],
    ["Phone Number", getVal("phone")],
    ["Email", getVal("email")],
    ["Age", getVal("age")],
    ["Occupation", getVal("occupation")],
    ["Social Service Activities", getVal("service")],
    ["Previous Achievements", getVal("achievements") || "N/A"],
    ["Full Address", getVal("address")],
    ["Registration Fee", "Rs. 2,999 (One-time)"]
  ];

  fields.forEach(([label, value]) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(`${label}:`, 15, y);

    doc.setFont("helvetica", "normal");
    const wrappedText = doc.splitTextToSize(String(value || "-"), 125);
    doc.text(wrappedText, 68, y);
    y += wrappedText.length * 6 + 3;

    if (y > 255) {
      doc.addPage();
      y = 20;
    }
  });

  y += 6;
  doc.line(15, y, 195, y);
  y += 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Contact for Complete Your Payment of Rs. 2999", 15, y);
  y += 7;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Phone: 9959711525, 9010661852", 15, y);
  y += 6;
  doc.text("Gmail: rajasheelafoundation@gmail.com", 15, y);

  return triggerPdfBlobDownload(doc, `${refId}_Rajasheela_Application.pdf`);
}

document.addEventListener('DOMContentLoaded', () => {
  const menuToggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');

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

  const revealElements = document.querySelectorAll('.reveal');
  let revealedOnce = false;

  const unlockAllSections = () => {
    if (revealedOnce) return;
    revealedOnce = true;
    revealElements.forEach((el) => {
      el.classList.add('visible');
      el.style.filter = 'none';
      el.style.opacity = '1';
      el.style.transform = 'none';
    });
  };

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
            setTimeout(() => {
              entry.target.style.filter = 'none';
            }, 700);
          }
        });
      },
      { root: null, rootMargin: '0px 0px -10px 0px', threshold: 0.01 }
    );

    revealElements.forEach((el) => revealObserver.observe(el));
    setTimeout(unlockAllSections, 1400);
  } else {
    unlockAllSections();
  }

  const candidateForm = document.getElementById('candidateForm');
  const formMessage = document.getElementById('formMessage');
  const submitBtn = document.getElementById('submitBtn');

  if (candidateForm) {
    candidateForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const file1 = candidateForm.querySelector('input[name="attachment1"]')?.files[0];
      const file2 = candidateForm.querySelector('input[name="attachment2"]')?.files[0];
      const file3 = candidateForm.querySelector('input[name="attachment3"]')?.files[0];

      if ((file1 && file1.size > 4.5 * 1024 * 1024) || (file2 && file2.size > 4.5 * 1024 * 1024) || (file3 && file3.size > 4.5 * 1024 * 1024)) {
        if (formMessage) {
          formMessage.innerHTML = '<strong>File Too Large:</strong> Each PDF must be under 4 MB.';
          formMessage.style.color = '#b91c1c';
        }
        return;
      }

      const data = new FormData(candidateForm);
      const refId = 'RF2027-' + Math.floor(100000 + Math.random() * 900000);
      const phoneVal = String(data.get('phone') || '');
      const submittedSnapshot = {
        fullName: String(data.get('fullName') || ''),
        fatherName: String(data.get('fatherName') || ''),
        phone: phoneVal,
        email: String(data.get('email') || ''),
        age: String(data.get('age') || ''),
        occupation: String(data.get('occupation') || ''),
        service: String(data.get('service') || ''),
        achievements: String(data.get('achievements') || ''),
        address: String(data.get('address') || '')
      };

      const submissionOverlay = document.getElementById('submissionOverlay');
      if (submissionOverlay) {
        submissionOverlay.classList.add('active');
        submissionOverlay.setAttribute('aria-hidden', 'false');
      }
      document.body.style.overflow = 'hidden';

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = 'Uploading & Submitting...';
      }
      if (formMessage) {
        formMessage.textContent = 'Uploading your details & PDFs to Google Sheets, please wait...';
        formMessage.style.color = '#0B1F3A';
      }

      try {
        const [pdf1Data, pdf2Data, pdf3Data] = await Promise.all([
          fileToBase64(file1),
          fileToBase64(file2),
          fileToBase64(file3)
        ]);

        const payload = new URLSearchParams();
        payload.append('action', 'register');
        payload.append('applicationId', refId);
        payload.append('fullName', data.get('fullName') || '');
        payload.append('fatherName', data.get('fatherName') || '');
        payload.append('phone', phoneVal);
        payload.append('email', data.get('email') || '');
        payload.append('age', data.get('age') || '');
        payload.append('occupation', data.get('occupation') || '');
        payload.append('service', data.get('service') || '');
        payload.append('achievements', data.get('achievements') || '');
        payload.append('address', data.get('address') || '');
        payload.append('pdf1Name', file1 ? file1.name : '');
        payload.append('pdf1Data', pdf1Data);
        payload.append('pdf2Name', file2 ? file2.name : '');
        payload.append('pdf2Data', pdf2Data);
        payload.append('pdf3Name', file3 ? file3.name : '');
        payload.append('pdf3Data', pdf3Data);

        await fetch(GOOGLE_SCRIPT_URL, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
          body: payload.toString()
        });

        const confirmAppId = document.getElementById('confirmAppId');
        const confirmPhone = document.getElementById('confirmPhone');
        if (confirmAppId) confirmAppId.value = refId;
        if (confirmPhone) confirmPhone.value = phoneVal;

        lastSubmittedApplication = { refId, details: submittedSnapshot };

        if (formMessage) {
          formMessage.innerHTML = `<strong>Submitted Successfully!</strong> Your Application ID is <strong>${refId}</strong>. Complete your ₹2,999 payment below.`;
          formMessage.style.color = '#15803d';
        }

        const downloadReceiptBtn = document.getElementById('downloadReceiptBtn');
        if (downloadReceiptBtn) {
          downloadReceiptBtn.style.display = 'inline-flex';
          downloadReceiptBtn.onclick = () => downloadApplicationPDF(refId, submittedSnapshot);
        }

        downloadApplicationPDF(refId, submittedSnapshot);
        candidateForm.reset();
        document.getElementById('payment')?.scrollIntoView({ behavior: 'smooth' });
      } catch (err) {
        if (formMessage) {
          formMessage.innerHTML = '<strong>Submission Error:</strong> Please check your internet connection and try again.';
          formMessage.style.color = '#b91c1c';
        }
      } finally {
        const submissionOverlay = document.getElementById('submissionOverlay');
        if (submissionOverlay) {
          submissionOverlay.classList.remove('active');
          submissionOverlay.setAttribute('aria-hidden', 'true');
        }
        document.body.style.overflow = '';

        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = 'Submit Application <span>→</span>';
        }
      }
    });
  }

  const paymentForm = document.getElementById('paymentForm');
  const payGatewayBtn = document.getElementById('payGatewayBtn');
  const confirmMessage = document.getElementById('confirmMessage');

  if (paymentForm) {
    paymentForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const appId = String(document.getElementById('confirmAppId')?.value || '').trim().toUpperCase();
      const phone = String(document.getElementById('confirmPhone')?.value || '').trim();

      if (payGatewayBtn) {
        payGatewayBtn.disabled = true;
        payGatewayBtn.textContent = 'Opening Payment Gateway...';
      }
      if (confirmMessage) {
        confirmMessage.textContent = 'Connecting to secure payment gateway, please wait...';
        confirmMessage.style.color = '#0B1F3A';
      }

      try {
        const orderUrl = `${GOOGLE_SCRIPT_URL}?action=createOrder&applicationId=${encodeURIComponent(appId)}`;
        const res = await fetch(orderUrl);
        const orderData = await res.json();

        if (!orderData.orderId) {
          throw new Error(orderData.error?.description || 'Could not create Razorpay order');
        }

        const options = {
          key: orderData.keyId,
          amount: orderData.amount,
          currency: 'INR',
          name: 'RAJASHEELA FOUNDATION',
          description: 'Registration Fee (' + appId + ')',
          order_id: orderData.orderId,
          prefill: {
            name: lastSubmittedApplication?.details?.fullName || '',
            email: lastSubmittedApplication?.details?.email || '',
            contact: phone
          },
          theme: { color: '#0B1F3A' },
          handler: async function (response) {
            if (confirmMessage) {
              confirmMessage.textContent = 'Confirming your payment in our records...';
              confirmMessage.style.color = '#0B1F3A';
            }
            const verifyBody = new URLSearchParams({
              action: 'verifyPayment',
              applicationId: appId,
              phone: phone,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });
            await fetch(GOOGLE_SCRIPT_URL, { method: 'POST', mode: 'no-cors', body: verifyBody });

            if (confirmMessage) {
              confirmMessage.innerHTML = `<strong>Payment Completed!</strong> ₹2,999 received for Application ID <strong>${appId}</strong> (Payment ID: <strong>${response.razorpay_payment_id}</strong>).`;
              confirmMessage.style.color = '#15803d';
            }
          }
        };

        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', function (resp) {
          if (confirmMessage) {
            confirmMessage.innerHTML = `<strong>Payment Failed:</strong> ${resp.error?.description || 'Please try again.'}`;
            confirmMessage.style.color = '#b91c1c';
          }
        });
        rzp.open();
      } catch (err) {
        if (confirmMessage) {
          confirmMessage.innerHTML = `<strong>Error:</strong> ${err.message || 'Unable to open payment gateway.'}`;
          confirmMessage.style.color = '#b91c1c';
        }
      } finally {
        if (payGatewayBtn) {
          payGatewayBtn.disabled = false;
          payGatewayBtn.innerHTML = 'Submit &amp; Pay ₹2,999 <span>→</span>';
        }
      }
    });
  }
});
