
(function () {
    // --- Configuration ---
    const CONFIG = {
        API_BASE: '.', // Local PHP files
        REDIRECT_UR: 'https://mbmsonlyflixv1.vercel.app/',
        PRICES: {
            'btn-comprar1190': 1190,
            'btn-comprar1990': 1990
        }
    };

    let state = {
        email: '',
        price: 0,
        txId: null,
        pixCode: '',
        timerInterval: null,
        pollInterval: null
    };

    // --- DOM Elements ---
    let modal, step1, step2, step3, emailInput, qrImg, pixCodeInput, timerDisplay;

    // --- Initialization ---
    function init() {
        injectModalStyles();
        createModalHTML();
        attachButtonListeners();
        attachVideoOverlayLogic(); // Previews (Cards)
        attachHeroBehavior();      // Hero VSL
        console.log('OnlyFlix Payment Module Initialized');
    }

    // --- HERO VSL BEHAVIOR (Visual Play Icon ONLY) ---
    function attachHeroBehavior() {
        const runHeroBinding = () => {
            // Target the Hero Section (Assuming it's the first section in main)
            const heroSection = document.querySelector('main > section:first-child');
            if (!heroSection) return;

            // Target the video container (look for aspect-video class or similar wrapper)
            // Based on observed code: <div className="relative w-full aspect-video ...">
            const container = heroSection.querySelector('.aspect-video');
            if (!container) return;

            // 1. Inject Visual Play Icon if missing
            if (!container.querySelector('.mf-play-icon')) {
                const icon = document.createElement('div');
                icon.className = 'mf-play-icon';
                // SVG Play Icon (Same style as others but managed separately)
                icon.innerHTML = `<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"></path></svg>`;
                container.appendChild(icon);
                console.log('Hero Play Icon injected');
            }

            // 2. Bind Listeners to the MAIN video (the one with controls)
            // React code toggles between a loop video and a main video.
            // We want to listen to the Main Video's state.
            const mainVideo = container.querySelector('video[controls]');

            if (mainVideo && !mainVideo.hasAttribute('data-hero-bound')) {
                // When Main Video plays -> Hide Icon
                mainVideo.addEventListener('play', () => {
                    const icon = container.querySelector('.mf-play-icon');
                    if (icon) icon.classList.add('hidden');
                });

                // When Main Video pauses -> Show Icon
                mainVideo.addEventListener('pause', () => {
                    const icon = container.querySelector('.mf-play-icon');
                    if (icon) icon.classList.remove('hidden');
                });

                // NOTE: We do NOT listen to 'ended'. No overlay for Hero.

                mainVideo.setAttribute('data-hero-bound', 'true');
                console.log('Hero Video listeners attached');
            }
        };

        // Run immediately
        runHeroBinding();

        // Run on mutations (React renders)
        const observer = new MutationObserver((mutations) => {
            runHeroBinding();
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }


    // --- PREVIEW VIDEOS BEHAVIOR (Overlay + Icon) ---
    function attachVideoOverlayLogic() {
        const runVideoBinding = () => {
            // Target the Premium Creators Section
            const premiumSection = document.getElementById('premium-creators');
            if (!premiumSection) return;

            // Find all videos in this section
            const videos = premiumSection.querySelectorAll('video');

            videos.forEach(video => {
                if (video.hasAttribute('data-overlay-bound')) return;

                // Mark as bound
                video.addEventListener('ended', handleVideoEnded);
                video.addEventListener('play', handleVideoPlay);
                video.addEventListener('pause', handleVideoPause);
                video.setAttribute('data-overlay-bound', 'true');

                // Add Initial Play Icon
                createPlayIcon(video);

                console.log('Video overlay listener attached');
            });
        };

        const createPlayIcon = (video) => {
            const parent = video.parentElement;
            if (parent.querySelector('.mf-play-icon')) return;

            const icon = document.createElement('div');
            icon.className = 'mf-play-icon';
            // Simple SVG Play Icon
            icon.innerHTML = `<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"></path></svg>`;
            parent.appendChild(icon);
        };

        const handleVideoPlay = (e) => {
            const video = e.target;
            const parent = video.parentElement;
            const icon = parent.querySelector('.mf-play-icon');
            if (icon) icon.classList.add('hidden');
        };

        const handleVideoPause = (e) => {
            const video = e.target;
            const parent = video.parentElement;

            // Do not show play icon if video ended (overlay takes precedence)
            if (video.ended) return;

            const icon = parent.querySelector('.mf-play-icon');
            if (icon) icon.classList.remove('hidden');
        };

        const handleVideoEnded = (e) => {
            const video = e.target;
            const parent = video.parentElement; // The relative wrapper

            // Hide play icon permanently for this session
            const icon = parent.querySelector('.mf-play-icon');
            if (icon) icon.style.display = 'none';

            // Check if overlay already exists
            if (parent.querySelector('.mf-video-overlay')) return;

            // Create Overlay
            const overlay = document.createElement('div');
            overlay.className = 'mf-video-overlay';
            overlay.innerHTML = `
                <h3>Assine para Ver Completo</h3>
                <p>Continue assistindo conteúdos exclusivos assinando nosso Premium.</p>
                <button class="mf-overlay-btn">VER PLANOS</button>
            `;

            // Button Action
            const btn = overlay.querySelector('button');
            btn.addEventListener('click', (ev) => {
                ev.stopPropagation(); // Don't trigger parents
                const pricing = document.getElementById('pricing');
                if (pricing) pricing.scrollIntoView({ behavior: 'smooth' });
            });

            // Prevent clicks on overlay from reaching video (e.g. play/pause)
            overlay.addEventListener('click', (ev) => ev.stopPropagation());

            // Append
            parent.appendChild(overlay);
        };

        // Run immediately
        runVideoBinding();

        // Run on mutations (React renders)
        const observer = new MutationObserver((mutations) => {
            runVideoBinding();
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    function injectModalStyles() {
        // Styles are loaded via payment.css in index.html, handled by agent
    }


    function createModalHTML() {
        const modalHTML = `
            <div id="mf-payment-modal">
                <div class="mf-modal-content">
                    <span class="mf-close">&times;</span>
                    

                    <!-- Step 1: Email -->
                    <div id="mf-step-1" class="mf-step active">
                        <h2 class="mf-title">Quase lá!</h2>
                        <p class="mf-subtitle">Informe seu melhor e-mail para liberar seu acesso.</p>
                        <input type="email" id="mf-email-input" class="mf-input" placeholder="Seu melhor e-mail" required>
                        <button id="mf-submit-email" class="mf-btn mf-btn-primary">CONTINUAR</button>
                    </div>

                    <!-- Step 2: Loading -->
                    <div id="mf-step-2" class="mf-step">
                        <h2 class="mf-title">Gerando PIX...</h2>
                        <div class="mf-loader"></div>
                        <p class="mf-subtitle">Aguarde enquanto preparamos seu pagamento seguro.</p>
                    </div>


                    <!-- Step 3: QR Code -->
                    <div id="mf-step-3" class="mf-step">
                        <h2 class="mf-title">Finalize seu Pagamento</h2>
                        <p class="mf-subtitle" style="margin-bottom: 10px;">Após o pagamento confirmado, você será redirecionado ao nosso site com todo o conteúdo Premium.</p>
                        
                        <div id="mf-plan-info" class="mf-plan-info">
                            <!-- Inserido via JS -->
                        </div>



                        <div class="mf-timer" id="mf-timer" style="margin-top: 10px;">15:00</div>
                        
                        <div class="mf-qr-container">
                            <img id="mf-qr-img" class="mf-qr-img" src="" alt="QR Code Pix">
                        </div>
                        
                        <div class="mf-copy-paste-container">
                            <input type="text" id="mf-pix-code-input" class="mf-copy-input" readonly>
                        </div>
                        
                        <button id="mf-copy-btn" class="mf-btn mf-btn-outline" style="margin-bottom: 10px;">COPIAR CÓDIGO PIX</button>
                        <button id="mf-check-btn" class="mf-btn mf-btn-primary">JÁ PAGUEI, VERIFICAR</button>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);


        // Bind Elements
        modal = document.getElementById('mf-payment-modal');
        step1 = document.getElementById('mf-step-1');
        step2 = document.getElementById('mf-step-2');
        step3 = document.getElementById('mf-step-3');
        emailInput = document.getElementById('mf-email-input');
        qrImg = document.getElementById('mf-qr-img');
        pixCodeInput = document.getElementById('mf-pix-code-input');
        timerDisplay = document.getElementById('mf-timer');

        // Close Listeners
        document.querySelector('.mf-close').addEventListener('click', closeModal);
        window.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

        // Step 1 Listener
        document.getElementById('mf-submit-email').addEventListener('click', handleEmailSubmit);

        // Step 3 Listeners
        document.getElementById('mf-copy-btn').addEventListener('click', copyPixCode);
        document.getElementById('mf-check-btn').addEventListener('click', manualCheckStatus);
    }



    function attachButtonListeners() {
        const runBinding = () => {
            // 1. Try by Class Name (Most reliable if classes exist)
            const buttons1190 = document.querySelectorAll('.btn-comprar1190');
            const buttons1990 = document.querySelectorAll('.btn-comprar1990');

            buttons1190.forEach(btn => {
                bindBtn(btn, 1190);
                // Check if inside pricing section to change text
                if (btn.closest('#pricing')) {
                    // It might be a wrapper around the button
                    if (btn.innerText.toUpperCase().includes('ASSINAR AGORA')) {
                        // We need to be careful not to break the HTML structure if it's complex
                        // But usually just replacing text node or innerText works for simple buttons
                        // The button component seems to be inside the anchor tag
                        const innerBtn = btn.querySelector('button');
                        if (innerBtn) innerBtn.innerText = 'SELECIONAR PLANO';
                        else btn.innerText = 'SELECIONAR PLANO';
                    }
                }
            });

            buttons1990.forEach(btn => {
                bindBtn(btn, 1990);
                if (btn.closest('#pricing')) {
                    if (btn.innerText.toUpperCase().includes('ASSINAR AGORA')) {
                        const innerBtn = btn.querySelector('button');
                        if (innerBtn) innerBtn.innerText = 'SELECIONAR PLANO';
                        else btn.innerText = 'SELECIONAR PLANO';
                    }
                }
            });


            // 2. Try by Text Content (Fallback) - REMOVED
            // We do not want to bind the popup to generic "Assinar Agora" buttons anymore.
            // They should act as anchors to #pricing (default HTML behavior).
        };

        const bindBtn = (btn, price) => {
            if (!btn.hasAttribute('data-mw-bound')) {
                // Ensure we kill any native behavior (like anchor links)
                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log('Opening Payment Modal via JS Force override');
                    openModal(price);
                }, true); // Use capture to ensure we get it first

                btn.setAttribute('data-mw-bound', 'true');
                btn.style.cursor = 'pointer'; // Ensure pointer cursor
                console.log(`Payment listener bound to button (${price}):`, btn);
            }
        };

        // Run immediately
        runBinding();

        // Run on mutations (React renders)
        const observer = new MutationObserver((mutations) => {
            runBinding();
        });

        observer.observe(document.body, { childList: true, subtree: true });
    }



    function openModal(price) {
        state.price = price;
        state.email = '';
        emailInput.value = '';

        // Update Plan Info based on price
        const isLifetime = price === 1990;
        const planName = isLifetime ? "ACESSO VITALÍCIO" : "PLANO 30 DIAS";
        const planPrice = isLifetime ? "R$ 19,90" : "R$ 11,90";

        const planInfoEl = document.getElementById('mf-plan-info');
        if (planInfoEl) {
            planInfoEl.innerHTML = `
                <span class="mf-plan-name">${planName}</span>
                <span class="mf-plan-price">${planPrice}</span>
            `;
        }

        step1.classList.add('active');
        step2.classList.remove('active');
        step3.classList.remove('active');

        modal.classList.add('active');
    }

    function closeModal() {
        modal.classList.remove('active');
        stopTimer();
        stopPolling();
    }

    async function handleEmailSubmit() {
        const email = emailInput.value;
        if (!email || !email.includes('@')) {
            alert('Por favor, insira um e-mail válido.');
            return;
        }
        state.email = email;

        // Move to Step 2
        step1.classList.remove('active');
        step2.classList.add('active');



        // API Call
        try {
            // URL do seu arquivo PHP na Hostinger que enviará o email
            // Atualizado com base no seu domínio de email
            const webhookBaseUrl = "https://onlyflix.sitoficial.shop/webhook.php";

            // PHP script expects: amount (cents or float), email, webhook_url
            const payload = {
                amount: state.price,
                email: state.email,
                webhook_url: `${webhookBaseUrl}?email=${encodeURIComponent(state.email)}`
            };


            let data;
            let response;

            // REAL MODE
            response = await fetch('/create_pix', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            // Read text first to avoid "body stream already read" if parsing fails
            const responseText = await response.text();

            try {
                data = JSON.parse(responseText);
            } catch (e) {
                console.error('Non-JSON response:', responseText);
                throw new Error('Erro na comunicação com o servidor. Resposta inválida.');
            }

            if (!data.data && !data.id) {
                if (!response.ok) {
                    // ... error handling
                }
            }

            if (!response.ok) {
                console.error('API Error Status:', response.status);
                console.error('API Error Body:', data);
                let errorMessage = `Erro ${response.status}`;
                if (data.message) errorMessage = data.message;
                if (data.errors) errorMessage += ' - ' + JSON.stringify(data.errors);

                throw new Error(errorMessage);
            }

            // (Error handling moved inside REAL MODE block or after parsing in structure above)



            console.log('API Create Response (FULL):', data);

            const root = data.data || data;

            // Extract ID
            const txId = root.id;

            // Extract Pix Copy/Paste Code (EMV)
            // Based on your screenshot, 'qr_code' contains the EMV code (000201...)
            let pixCode = root.qr_code_text || root.emv || root.payload || root.pix_code;

            if (!pixCode && root.qr_code && typeof root.qr_code === 'string' && root.qr_code.startsWith('000201')) {
                pixCode = root.qr_code;
            }

            // Extract or Generate QR Image
            let qrImage = root.qr_code_base64 || root.qr_code_url || root.qrcode_url;

            // If the API didn't give a dedicated image URL but we have the code, generate it.
            if (!qrImage && pixCode) {
                // Use a reliable public QR code generator
                qrImage = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(pixCode)}`;
            }

            if (pixCode && txId) {
                state.txId = txId;
                renderPix(qrImage, pixCode);
                startPolling(txId);
            } else {
                console.error('API Response Structure Mismatch. Keys:', Object.keys(root));
                // Keep debug just in case, but usually this catches it
                alert('Erro: Não foi possível obter o código Pix da resposta.\n\n' + JSON.stringify(root, null, 2));

                step2.classList.remove('active');
                step1.classList.add('active');
            }
        } catch (error) {
            console.error('Payment Error:', error);
            alert(`Erro ao criar Pix: ${error.message}`);
            step2.classList.remove('active');
            step1.classList.add('active');
        }
    }

    function renderPix(qrImage, pixCode) {
        state.pixCode = pixCode;

        // Handle Base64 vs URL
        qrImg.src = qrImage;
        pixCodeInput.value = pixCode;

        step2.classList.remove('active');
        step3.classList.add('active');

        startTimer(15 * 60); // 15 mins
    }

    function copyPixCode() {
        navigator.clipboard.writeText(state.pixCode).then(() => {
            const btn = document.getElementById('mf-copy-btn');
            const originalText = btn.innerText;
            btn.innerText = 'COPIADO!';
            setTimeout(() => btn.innerText = originalText, 2000);
        });
    }

    // --- Timer Logic ---
    function startTimer(duration) {
        stopTimer();
        let timer = duration, minutes, seconds;
        state.timerInterval = setInterval(function () {
            minutes = parseInt(timer / 60, 10);
            seconds = parseInt(timer % 60, 10);

            minutes = minutes < 10 ? "0" + minutes : minutes;
            seconds = seconds < 10 ? "0" + seconds : seconds;

            timerDisplay.textContent = minutes + ":" + seconds;

            if (--timer < 0) {
                stopTimer();
                timerDisplay.textContent = "EXPIRADO";
                alert("O tempo para pagamento expirou. Gere um novo Pix.");
                closeModal();
            }
        }, 1000);
    }

    function stopTimer() {
        if (state.timerInterval) clearInterval(state.timerInterval);
    }

    // --- Polling Logic ---
    function startPolling(txId) {
        stopPolling();
        state.pollInterval = setInterval(async () => {
            await checkStatus(txId);
        }, 5000); // Check every 5 seconds
    }

    function stopPolling() {
        if (state.pollInterval) clearInterval(state.pollInterval);
    }

    async function checkStatus(txId) {
        // Use our Node proxy
        const url = `/check_status?id=${txId}`;

        try {
            let data;
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json'
                }
            });

            if (response.ok) {
                data = await response.json();
            } else {
                console.warn('Consulta falhou:', response.status);
                return;
            }

            if (data) {
                console.log('Status Check:', data);

                let status = '';
                if (data.status) status = data.status.toString().toUpperCase();
                if (data.paid) status = 'PAID';

                // Status possíveis de sucesso
                if (status === 'PAID' || status === 'APPROVED' || status === 'CONCLUIDA' || status === 'COMPLETED' || status === 'SUCCEEDED') {
                    stopPolling();
                    const btn = document.getElementById('mf-check-btn');
                    if (btn) btn.innerText = 'PAGAMENTO APROVADO!';

                    setTimeout(() => {
                        window.location.href = CONFIG.REDIRECT_UR;
                    }, 1000);
                }
            }
        } catch (e) {
            console.error('Erro na requisição:', e);
        }
    }


    function manualCheckStatus() {
        if (state.txId) {
            checkStatus(state.txId);
            // Visual feedback
            const btn = document.getElementById('mf-check-btn');
            const original = btn.innerText;
            btn.innerText = 'VERIFICANDO...';
            setTimeout(() => btn.innerText = original, 2000);
        }
    }

    // Start
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
