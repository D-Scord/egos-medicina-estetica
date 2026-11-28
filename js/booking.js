/*========== AGENDAMIENTO DE CITAS ==========*/
(() => {
    /* ---------- CONFIGURACIÓN: edita solo esta parte ---------- */
    // Los datos del consultorio se editan en index.html (window.EGOS)
    const G = window.EGOS || {};
    const CONFIG = {
        whatsapp: G.whatsapp || '59170000000',
        clinicName: G.clinicName || 'el consultorio',
        // Antelación mínima para reservar el mismo día (en minutos)
        minLeadMinutes: 60,
        // Cuántos días hacia adelante se puede agendar
        maxDaysAhead: 90
    };

    const weekdaySlots = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
    const saturdaySlots = ['09:00', '10:00', '11:00'];

    // 0 = domingo ... 6 = sábado. Un arreglo vacío significa que no se atiende ese día.
    const SCHEDULE = {
        0: [],
        1: weekdaySlots,
        2: weekdaySlots,
        3: weekdaySlots,
        4: weekdaySlots,
        5: weekdaySlots,
        6: saturdaySlots
    };
    /* ---------------------------------------------------------- */

    const form = document.querySelector('#bookingForm');
    if (!form) return;

    const nameInput = form.querySelector('#b-name');
    const phoneInput = form.querySelector('#b-phone');
    const serviceInput = form.querySelector('#b-service');
    const dateInput = form.querySelector('#b-date');
    const timeInput = form.querySelector('#b-time');
    const notesInput = form.querySelector('#b-notes');
    const slotGrid = form.querySelector('#slotGrid');
    const msg = document.querySelector('#bookingMsg');

    const toISO = d =>
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    const parseISO = s => {
        const [y, m, d] = s.split('-').map(Number);
        return new Date(y, m - 1, d);
    };

    const setMsg = (text, type = '') => {
        msg.textContent = text;
        msg.className = 'booking-msg' + (type ? ' ' + type : '');
    };

    const showHint = text => {
        slotGrid.innerHTML = '';
        const p = document.createElement('p');
        p.className = 'slot-hint';
        p.textContent = text;
        slotGrid.appendChild(p);
    };

    /* rango de fechas permitido */
    const today = new Date();
    const last = new Date();
    last.setDate(last.getDate() + CONFIG.maxDaysAhead);
    dateInput.min = toISO(today);
    dateInput.max = toISO(last);

    /* dibuja los horarios disponibles para la fecha elegida */
    function renderSlots() {
        timeInput.value = '';

        if (!dateInput.value) {
            showHint('Primero elige una fecha.');
            return;
        }

        const date = parseISO(dateInput.value);
        const slots = SCHEDULE[date.getDay()] || [];

        if (!slots.length) {
            showHint('No atendemos ese día. Por favor elige otra fecha.');
            return;
        }

        const now = new Date();
        slotGrid.innerHTML = '';
        let available = 0;

        slots.forEach(time => {
            const [h, m] = time.split(':').map(Number);
            const slotDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m);
            const tooSoon = slotDate - now < CONFIG.minLeadMinutes * 60000;

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'slot-btn';
            btn.dataset.time = time;
            btn.textContent = time;
            btn.setAttribute('aria-pressed', 'false');
            btn.disabled = tooSoon;
            if (!tooSoon) available++;
            slotGrid.appendChild(btn);
        });

        if (!available) {
            showHint('Ya no quedan horarios para esta fecha. Elige otro día.');
        }
    }

    dateInput.addEventListener('change', () => {
        setMsg('');
        renderSlots();
    });

    slotGrid.addEventListener('click', e => {
        const btn = e.target.closest('.slot-btn');
        if (!btn || btn.disabled) return;

        slotGrid.querySelectorAll('.slot-btn').forEach(b => {
            b.classList.remove('selected');
            b.setAttribute('aria-pressed', 'false');
        });

        btn.classList.add('selected');
        btn.setAttribute('aria-pressed', 'true');
        timeInput.value = btn.dataset.time;
        setMsg('');
    });

    form.addEventListener('submit', e => {
        e.preventDefault();

        const name = nameInput.value.trim();
        const phone = phoneInput.value.trim();
        const service = serviceInput.value;
        const dateValue = dateInput.value;
        const time = timeInput.value;
        const notes = notesInput.value.trim();
        const phoneDigits = phone.replace(/\D/g, '');

        if (name.length < 3) return setMsg('Por favor escribe tu nombre completo.', 'error');
        if (phoneDigits.length < 7 || phoneDigits.length > 15) return setMsg('Escribe un número de teléfono válido.', 'error');
        if (!service) return setMsg('Elige el tratamiento que te interesa.', 'error');
        if (!dateValue) return setMsg('Elige una fecha para tu cita.', 'error');
        if (!time) return setMsg('Elige un horario disponible.', 'error');

        const prettyDate = parseISO(dateValue).toLocaleDateString('es-BO', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });

        const lines = [
            `Hola, quisiera agendar una cita en ${CONFIG.clinicName}.`,
            '',
            `Nombre: ${name}`,
            `Teléfono: ${phone}`,
            `Tratamiento: ${service}`,
            `Fecha: ${prettyDate}`,
            `Hora: ${time}`
        ];
        if (notes) lines.push(`Comentarios: ${notes}`);

        const url = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
        window.open(url, '_blank', 'noopener');

        setMsg('Se abrió WhatsApp con tu solicitud. Envía el mensaje y te confirmaremos la cita.', 'success');
    });

    renderSlots();
})();
