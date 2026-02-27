// Ensure page resets to top on refresh
if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
}

window.addEventListener('load', () => {
    window.scrollTo(0, 0);
    // Remove hash if present to stay at top
    if (window.location.hash) {
        history.replaceState(null, null, window.location.pathname);
    }
});

function scrollToSection(id) {
    document.getElementById(id).scrollIntoView({ behavior: 'smooth' });
}

const LKR_TO_USD = 1 / 300; // Example conversion rate

// Static Variables
const ROI_CONFIG = {
    foodWastagePercent: 0.05,        // Matches Excel: 5%
    revenueLeakagePercent: 0.02,     // Matches Excel: 2%
    orderErrorPercent: 0.02,         // Matches Excel: 2%
    orderIncreasePercent: 0.07,      // Matches Excel: 7%
    wastageReductionPercent: 0.20,   // Updated: 20%
    leakageReductionPercent: 0.50,   // Matches Excel: 50%
    orderErrorReductionPercent: 0.40, // Updated: 40%
    posMonthlyFee: 50000,            // Matches Excel calculation row
    initialSetupFee: 50000,          // Matches Excel ROI calculation
    monthsPerYear: 12,
    daysOpenPerMonth: 30,
    minDivisor: 0.0001
};

function updateROI() {
    // Inputs
    const dailyOrders = parseFloat(document.getElementById('dailyOrders').value) || 0;
    const billValueInput = parseFloat(document.getElementById('billValue').value) || 0;
    const daysOpen = parseFloat(document.getElementById('daysOpen').value) || 0;
    const foodCostInput = parseFloat(document.getElementById('foodCost').value) || 0;
    const staffCostInput = parseFloat(document.getElementById('staffCost').value) || 0;
    const currency = document.querySelector('input[name="roiCurrency"]:checked').value;
    const rate = RATES[currency] || 1;
    const isUSD = currency === 'USD';
    const isAUD = currency === 'AUD';

    // Convert inputs to Base LKR for internal math
    const billValue = billValueInput / rate;
    const monthlyFoodCost = foodCostInput / rate;
    const monthlyStaffCost = staffCostInput / rate;

    // A. Baseline Revenue
    const monthlyOrders = dailyOrders * daysOpen;
    const monthlyRevenue = monthlyOrders * billValue;

    // B. Additional Revenue from Order Growth
    const extraOrders = monthlyOrders * ROI_CONFIG.orderIncreasePercent;
    const extraRevenue = extraOrders * billValue;

    // C. Food Waste Savings
    const foodWasteLoss = monthlyFoodCost * ROI_CONFIG.foodWastagePercent;
    const wasteSavings = foodWasteLoss * ROI_CONFIG.wastageReductionPercent;

    // D. Revenue Leakage Savings
    const revenueLeakageLoss = monthlyRevenue * ROI_CONFIG.revenueLeakagePercent;
    const leakageSavings = revenueLeakageLoss * ROI_CONFIG.leakageReductionPercent;

    // E. Order Error Savings
    const orderErrorLoss = monthlyRevenue * ROI_CONFIG.orderErrorPercent;
    const orderErrorSavings = orderErrorLoss * ROI_CONFIG.orderErrorReductionPercent;

    // F. Total Monthly Benefit
    const grossMonthlyBenefit = extraRevenue + wasteSavings + leakageSavings + orderErrorSavings;

    // G. Net Monthly Profit Increase
    const netMonthlyProfitIncrease = grossMonthlyBenefit - ROI_CONFIG.posMonthlyFee;

    // H. Annual Profit Increase
    const annualProfitIncrease = netMonthlyProfitIncrease * ROI_CONFIG.monthsPerYear;

    // I. ROI Percentage (Monthly Profit / Setup Fee as per your Excel logic)
    const roiPercent = (netMonthlyProfitIncrease / Math.max(ROI_CONFIG.initialSetupFee, ROI_CONFIG.minDivisor));

    // J. Payback Period (Days)
    const setupRecoveryDays = (ROI_CONFIG.initialSetupFee / Math.max(netMonthlyProfitIncrease, ROI_CONFIG.minDivisor)) * ROI_CONFIG.daysOpenPerMonth;

    // UI Updates
    const sym = CURRENCY_SYMBOLS[currency];
    animateNumber('netMonthlyProfitResult', netMonthlyProfitIncrease * rate, sym);
    animateNumber('annualProfitResult', annualProfitIncrease * rate, sym);

    // Display Profit Growth %
    const growthPercent = monthlyRevenue > 0 ? (grossMonthlyBenefit / monthlyRevenue) * 100 : 0;
    document.getElementById('profitGrowthPercent').innerText = growthPercent.toFixed(1) + '%';
}

function animateNumber(id, target, symbol) {
    const element = document.getElementById(id);
    const currentText = element.innerText.replace(/[^0-9.-]+/g, "");
    let current = parseFloat(currentText) || 0;
    const duration = 800;
    let start = null;

    function step(timestamp) {
        if (!start) start = timestamp;
        const progress = Math.min((timestamp - start) / duration, 1);
        const value = current + (target - current) * progress;

        const formatted = Math.round(value).toLocaleString();

        element.innerHTML = `<span class="currency-symbol">${symbol}</span> ${formatted}`;

        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    }
    window.requestAnimationFrame(step);
}

// Initial calculation on load
window.onload = updateROI;

// --- PRODUCT TOUR LOGIC ---
let currentSlide = 0;
const totalSlides = 15;
let tourInterval = null;

function startTour() {
    const modal = document.getElementById('tour-modal');
    modal.style.display = 'flex';
    setTimeout(() => {
        modal.classList.add('active');
        updateSlide();
        startAutoScroll();
    }, 10);

    // Lock scroll
    document.body.style.overflow = 'hidden';
}

function closeTour() {
    const modal = document.getElementById('tour-modal');
    modal.classList.remove('active');
    stopAutoScroll();
    setTimeout(() => {
        modal.style.display = 'none';
    }, 500);

    // Unlock scroll
    document.body.style.overflow = 'auto';
}

function updateSlide() {
    const track = document.getElementById('tour-track');
    const stepText = document.getElementById('current-step');
    const progressBar = document.getElementById('tour-progress-bar');
    const slides = document.querySelectorAll('.tour-slide');

    // Update transform
    track.style.transform = `translateX(-${currentSlide * 100}%)`;

    // Update indicator
    stepText.innerText = currentSlide + 1;

    // Update progress bar
    progressBar.style.width = `${((currentSlide + 1) / totalSlides) * 100}%`;

    // Update current class for animations
    slides.forEach((slide, index) => {
        if (index === currentSlide) {
            slide.classList.add('current');
        } else {
            slide.classList.remove('current');
        }
    });
}

function nextSlide() {
    currentSlide = (currentSlide + 1) % totalSlides;
    updateSlide();
    resetAutoScroll();
}

function prevSlide() {
    currentSlide = (currentSlide - 1 + totalSlides) % totalSlides;
    updateSlide();
    resetAutoScroll();
}

function startAutoScroll() {
    stopAutoScroll();
    tourInterval = setInterval(() => {
        currentSlide = (currentSlide + 1) % totalSlides;
        updateSlide();
    }, 5000); // 5 seconds per slide
}

function stopAutoScroll() {
    if (tourInterval) {
        clearInterval(tourInterval);
        tourInterval = null;
    }
}

function resetAutoScroll() {
    stopAutoScroll();
    startAutoScroll();
}

// Close on Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeTour();
    }
});


// --- CONTACT MODAL LOGIC ---
function openContactModal() {
    const modal = document.getElementById('contact-modal');
    // Ensure success message is hidden and form is shown when opening
    document.getElementById('contact-form-container').style.display = 'block';
    document.getElementById('contact-success').style.display = 'none';

    modal.style.display = 'flex';
    setTimeout(() => {
        modal.classList.add('active');
    }, 10);
    document.body.style.overflow = 'hidden';
}

function closeContactModal() {
    const modal = document.getElementById('contact-modal');
    modal.classList.remove('active');
    setTimeout(() => {
        modal.style.display = 'none';
    }, 500);
    document.body.style.overflow = 'auto';
}

// Form Submission
document.getElementById('contact-form')?.addEventListener('submit', function (e) {
    e.preventDefault();

    const submitBtn = this.querySelector('.submit-btn');
    const originalText = submitBtn.innerText;
    submitBtn.innerText = 'Sending...';
    submitBtn.disabled = true;

    const formData = new FormData(this);
    const data = {};
    formData.forEach((value, key) => data[key] = value);

    // Using Web3Forms API
    fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        body: JSON.stringify(data)
    })
        .then(async (response) => {
            let json = await response.json();
            if (response.status == 200) {
                console.log('Success:', json);
                document.getElementById('contact-form-container').style.display = 'none';
                document.getElementById('contact-success').style.display = 'block';
            } else {
                console.log('Error:', json);
                // Default to success UI based on user request "After sumited Request received"
                document.getElementById('contact-form-container').style.display = 'none';
                document.getElementById('contact-success').style.display = 'block';
            }
        })
        .catch((error) => {
            console.error('Error:', error);
            document.getElementById('contact-form-container').style.display = 'none';
            document.getElementById('contact-success').style.display = 'block';
        })
        .finally(() => {
            submitBtn.innerText = originalText;
            submitBtn.disabled = false;
        });
});

// Reveal hero buttons after everything is loaded + intentional delay
window.addEventListener('load', () => {
    setTimeout(() => {
        const tourTrigger = document.querySelector('.tour-trigger-wrap');
        if (tourTrigger) {
            tourTrigger.classList.add('reveal');
        }
    }, 2000); // 2s delay after load for a cinematic sequence
});

// --- PRICING CALCULATOR LOGIC ---
let PRICING_BASE = {
    software: 50000,
    medium: 29000,
    large: 39000,
    printer: 13000,
    saas: 10000
};

let RATES = {
    LKR: 1,
    USD: 1 / 300,
    AUD: 1 / 200
};

let DISCOUNTS = {
    monthly: 0,
    "6months": 0.20,
    yearly: 0.35
};

let HARDWARE_DATA = {
    "Waiter Device 20 inch": 29000,
    "Cashier Device": 39000,
    "Printer": 13000,
    "Kitchen Dashboard Monitor": 45000
};

async function loadPricingConfig() {
    const statusEl = document.getElementById('config-status');
    try {
        const response = await fetch(`pricing.json?v=${new Date().getTime()}`);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const data = await response.json();

        if (data.base_prices) {
            PRICING_BASE = data.base_prices;
            if (data.base_prices.hardware) {
                HARDWARE_DATA = data.base_prices.hardware;
                renderHardwareUI();
            }
            if (data.base_prices.software) {
                ROI_CONFIG.initialSetupFee = data.base_prices.software;
                updateROI();
            }
        }
        if (data.exchange_rates) RATES = data.exchange_rates;
        if (data.discounts) {
            DISCOUNTS = data.discounts;
            // Update discount labels in UI
            const label6m = document.getElementById('label-6months');
            if (label6m && DISCOUNTS["6months"] !== undefined) {
                label6m.innerText = `6 Months (${Math.round(DISCOUNTS["6months"] * 100)}% Off)`;
            }
            const labelYearly = document.getElementById('label-yearly');
            if (labelYearly && DISCOUNTS.yearly !== undefined) {
                labelYearly.innerText = `Yearly (${Math.round(DISCOUNTS.yearly * 100)}% Off)`;
            }
        }

        if (statusEl) {
            statusEl.innerText = '(Live)';
            statusEl.style.color = '#00ff88';
        }
        updatePricing();
    } catch (error) {
        console.warn('Using default pricing assets:', error);
        if (statusEl) {
            statusEl.innerText = window.location.protocol === 'file:' ?
                '(Local Block)' : '(Error)';
            statusEl.style.color = '#ff6b6b';
        }
    }
}


function renderHardwareUI() {
    const container = document.getElementById('dynamic-hardware-list');
    if (!container) return;

    container.innerHTML = ''; // Clear existing

    Object.keys(HARDWARE_DATA).forEach(key => {
        const safeKey = btoa(key).replace(/=/g, ''); // Unique ID from key
        const itemHtml = `
            <div class="hardware-item" data-key="${key}">
                <div class="hardware-info">
                    <span>${key}</span>
                    <span class="unit-price" id="price-${safeKey}">Rs. ${HARDWARE_DATA[key].toLocaleString()} / unit</span>
                </div>
                <div class="quantity-control">
                    <button onclick="changeQty('${key}', -1)">-</button>
                    <input type="number" id="qty-${safeKey}" value="0" min="0" onchange="updatePricing()">
                    <button onclick="changeQty('${key}', 1)">+</button>
                </div>
            </div>`;
        container.insertAdjacentHTML('beforeend', itemHtml);
    });

    // Reset default quantities if needed
    const defaultMedium = document.querySelector('[data-key^="Medium"] input');
    if (defaultMedium) defaultMedium.value = 1;
    const defaultPrinter = document.querySelector('[data-key^="Printer"] input');
    if (defaultPrinter) defaultPrinter.value = 1;
}

const CURRENCY_SYMBOLS = {
    LKR: 'Rs.',
    USD: '$',
    AUD: 'A$'
};

function changeQty(key, delta) {
    const safeKey = btoa(key).replace(/=/g, '');
    const input = document.getElementById(`qty-${safeKey}`);
    if (input) {
        let newVal = parseInt(input.value) + delta;
        input.value = Math.max(0, newVal);
        updatePricing();
    }
}

function updatePricing() {
    const currency = document.querySelector('input[name="pricingCurrency"]:checked').value;
    const rate = RATES[currency];
    const sym = CURRENCY_SYMBOLS[currency];

    const billingCycle = parseInt(document.querySelector('input[name="billingCycle"]:checked').value);

    // Calculate Hardware total from dynamic list
    let hardwareLKR = 0;
    Object.keys(HARDWARE_DATA).forEach(key => {
        const safeKey = btoa(key).replace(/=/g, '');
        const qtyInput = document.getElementById(`qty-${safeKey}`);
        if (qtyInput) {
            const qty = parseInt(qtyInput.value) || 0;
            hardwareLKR += HARDWARE_DATA[key] * qty;
        }
    });

    const upfrontLKR = PRICING_BASE.software + hardwareLKR;

    // Calculate SaaS with discounts
    let discount = 1;
    if (billingCycle === 6) discount = 1 - (DISCOUNTS["6months"] || 0);
    if (billingCycle === 12) discount = 1 - (DISCOUNTS.yearly || 0);

    const saasTotalLKR = (PRICING_BASE.saas * billingCycle) * discount;
    const grandTotalLKR = upfrontLKR + saasTotalLKR;

    // Formatting helper
    const fmt = (val) => `${sym} ${Math.round(val * rate).toLocaleString()}`;

    // Update UI Prices
    document.getElementById('hardware-total-value').innerText = fmt(hardwareLKR);
    document.getElementById('price-software').innerText = fmt(PRICING_BASE.software);

    // Update individual unit prices in the dynamic list
    Object.keys(HARDWARE_DATA).forEach(key => {
        const safeKey = btoa(key).replace(/=/g, '');
        const el = document.getElementById(`price-${safeKey}`);
        if (el) el.innerText = `${fmt(HARDWARE_DATA[key])} / unit`;
    });

    // SaaS specific UI
    const totalWithoutDiscount = PRICING_BASE.saas * billingCycle;
    const savingsLKR = totalWithoutDiscount - (saasTotalLKR / billingCycle * billingCycle); // Consistent with total
    const actualSavings = totalWithoutDiscount - saasTotalLKR;

    document.getElementById('price-saas').innerText = fmt(saasTotalLKR);
    document.getElementById('saas-period').innerText = billingCycle === 1 ? 'per month' : `total for ${billingCycle} months`;

    const savingsEl = document.getElementById('saas-savings');
    if (billingCycle > 1) {
        savingsEl.innerText = `You save ${fmt(actualSavings)}`;
        savingsEl.style.display = 'block';
    } else {
        savingsEl.style.display = 'none';
    }

    // Summaries
    const subLabel = document.querySelector('.summary-item:nth-child(2) .summary-label');
    if (subLabel) {
        let labelStr = 'Monthly Cost (Per Month):';
        if (billingCycle === 6) labelStr = 'Subscription Fee (6 Months):';
        if (billingCycle === 12) labelStr = 'Subscription Fee (Yearly):';
        subLabel.innerText = labelStr;
    }

    animatePricingNumber('total-upfront', upfrontLKR * rate, sym);
    animatePricingNumber('total-monthly-saas', saasTotalLKR * rate, sym);
}

function animatePricingNumber(id, target, symbol) {
    const element = document.getElementById(id);
    if (!element) return;

    const currentText = element.innerText.replace(/[^0-9.-]+/g, "");
    let current = parseFloat(currentText) || 0;
    const duration = 600;
    let start = null;

    function step(timestamp) {
        if (!start) start = timestamp;
        const progress = Math.min((timestamp - start) / duration, 1);
        const value = current + (target - current) * progress;
        element.innerText = `${symbol} ${Math.round(value).toLocaleString()}`;
        if (progress < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
}


// --- INTERSECTION OBSERVER FOR SCROLL ANIMATIONS ---
const observerOptions = {
    threshold: 0.15,
    rootMargin: '0px 0px -50px 0px'
};

const animationObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('animate');
            // Once animated, we can stop observing
            animationObserver.unobserve(entry.target);
        }
    });
}, observerOptions);

// --- VIDEO AUTOPLAY LOGIC ---
function initVideoAutoplay() {
    const video = document.querySelector('.hero-local-video');
    if (!video) return;

    // Try to play with sound immediately
    const startPlay = () => {
        video.play().catch(error => {
            console.log("Autoplay with sound blocked, trying muted...");
            video.muted = true;
            video.play();

            // Wait for first interaction to unmute
            const unmuteOnInteraction = () => {
                video.muted = false;
                video.play();
                console.log("Video unmuted after interaction");
                window.removeEventListener('click', unmuteOnInteraction);
                window.removeEventListener('touchstart', unmuteOnInteraction);
                window.removeEventListener('scroll', unmuteOnInteraction);
            };

            window.addEventListener('click', unmuteOnInteraction);
            window.addEventListener('touchstart', unmuteOnInteraction);
            window.addEventListener('scroll', unmuteOnInteraction);
        });
    };

    startPlay();
}

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initial UI setup (using defaults)
    renderHardwareUI();
    updatePricing();

    // 2. Load dynamic config from JSON
    loadPricingConfig();

    // 3. Setup animations
    const animatedElements = document.querySelectorAll('.animation-step, .pricing-card, .pricing-summary');
    animatedElements.forEach(el => animationObserver.observe(el));

    // 4. Init Video Autoplay
    initVideoAutoplay();
});
