document.addEventListener('DOMContentLoaded', function() {
    // SELETORES GERAIS
    const form = document.querySelector('.dreamCalc__form');
    const personalDataSection = document.getElementById('personalData');
    const mainButton = document.getElementById('mainActionBtn');
    const buttonText = mainButton.querySelector('.dreamCalc__btn-text');
    const resultsSection = document.getElementById('resultsSection');
    const lockMessage = document.getElementById('lockMessage');
    const initialFields = [
        document.getElementById('objetivo'),
        document.getElementById('valorObjetivo'),
        document.getElementById('aporteMensal')
    ];

    // FUNÇÃO DE CÁLCULO
    function calculateAndDisplayResults() {
        const objetivo = document.getElementById('objetivo').value;
        const valorObjetivo = getUnmaskedValue(document.getElementById('valorObjetivo').value);
        const valorInicial = getUnmaskedValue(document.getElementById('valorInicial').value) || 0;
        const aporteMensal = getUnmaskedValue(document.getElementById('aporteMensal').value);
        const taxaJurosMensal = 0.0049;
        const resultsSummary = document.getElementById('resultsSummary');
        const formatCurrency = (value) => (value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

        document.querySelector('[data-result="valorObjetivo"]').textContent = formatCurrency(valorObjetivo);
        document.querySelector('[data-result="valorInicial"]').textContent = formatCurrency(valorInicial);
        document.querySelector('[data-result="aporteMensal"]').textContent = formatCurrency(aporteMensal);

        if (valorInicial >= valorObjetivo) {
            resultsSummary.innerHTML = `Parabéns! Você já pode realizar seu sonho de <strong>${objetivo || 'conquistar seu objetivo'}</strong>!`;
            return;
        }

        if (aporteMensal <= 0) {
            if (form.classList.contains('dreamCalc__form--locked')) {
                alert("O valor do aporte mensal deve ser maior que zero para atingir seu objetivo.");
            }
            resultsSummary.innerHTML = `Adicione um valor de aporte mensal para calcular o tempo.`;
            return;
        }

        const i = taxaJurosMensal;
        const fv = valorObjetivo;
        const pv = valorInicial;
        const pmt = aporteMensal;

        if ((pv * i + pmt) <= 0 || (fv * i + pmt) < (pv * i + pmt)) {
            resultsSummary.innerHTML = `Com esses valores, seu objetivo não será alcançado. Considere aumentar o aporte.`;
            return;
        }

        const meses = Math.log((fv * i + pmt) / (pv * i + pmt)) / Math.log(1 + i);

        if (isNaN(meses) || meses <= 0) {
            resultsSummary.innerHTML = `Não foi possível calcular o tempo com os valores fornecidos.`;
            return;
        }

        const anos = Math.floor(meses / 12);
        const mesesRestantes = Math.ceil(meses % 12);

        let resultadoTexto = `Para realizar seu sonho de <strong>${objetivo || 'conquistar seu objetivo'}</strong>, você levará `;
        if (anos > 0) resultadoTexto += `<strong>${anos} ano${anos > 1 ? 's' : ''}</strong>`;
        if (anos > 0 && mesesRestantes > 0) resultadoTexto += " e ";
        if (mesesRestantes > 0 || anos === 0) resultadoTexto += `<strong>${mesesRestantes} mes${mesesRestantes !== 1 ? 'es' : ''}</strong>`;

        resultsSummary.innerHTML = resultadoTexto;
    }

    // FUNÇÕES DE MÁSCARA
    function applyCurrencyMask(inputElement) {
        inputElement.addEventListener('input', (e) => {
            let value = e.target.value.replace(/\D/g, '');
            if (!value) { e.target.value = ''; return; }
            const numberValue = parseInt(value, 10) / 100;
            e.target.value = numberValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
        });
    }

    // VERSÃO FINAL E ROBUSTA DA MÁSCARA DE TELEFONE
    function applyPhoneMask(inputElement) {
        inputElement.addEventListener('input', (e) => {
            let digits = e.target.value.replace(/\D/g, '').slice(0, 11);
            if (digits.length > 7) {
                digits = `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
            } else if (digits.length > 2) {
                digits = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
            } else if (digits.length > 0) {
                digits = `(${digits}`;
            }
            e.target.value = digits;
        });
    }

    function getUnmaskedValue(maskedValue) {
        if (!maskedValue) return 0;
        const numericString = String(maskedValue).replace(/\D/g, '');
        if (!numericString) return 0;
        return parseFloat(numericString) / 100;
    }

    applyCurrencyMask(document.getElementById('valorObjetivo'));
    applyCurrencyMask(document.getElementById('valorInicial'));
    applyCurrencyMask(document.getElementById('aporteMensal'));
    applyPhoneMask(document.getElementById('telefone'));

    // LÓGICA DO FORMULÁRIO PRINCIPAL
    function areInitialFieldsValid() { return initialFields.every(field => field.checkValidity()); }

    function handleFieldInput() {
        if (personalDataSection.classList.contains('dreamCalc__personal-data--hidden') && areInitialFieldsValid()) {
            personalDataSection.classList.remove('dreamCalc__personal-data--hidden');
            buttonText.textContent = 'Finalizar Meta';
        }
    }
    initialFields.forEach(field => { field.addEventListener('input', handleFieldInput); });

    form.addEventListener('submit', function(event) {
        event.preventDefault();
        if (form.checkValidity()) {
            calculateAndDisplayResults();
            resultsSection.classList.remove('dreamResults--hidden');
            form.classList.add('dreamCalc__form--locked');
            lockMessage.classList.remove('dreamCalc__lock-message--hidden');
        } else { form.reportValidity(); }
    });

    form.addEventListener('reset', function() {
        personalDataSection.classList.add('dreamCalc__personal-data--hidden');
        resultsSection.classList.add('dreamResults--hidden');
        form.classList.remove('dreamCalc__form--locked');
        lockMessage.classList.add('dreamCalc__lock-message--hidden');
    });

    // LÓGICA DE EDIÇÃO DOS RESULTADOS (CORREÇÃO FINAL)
    if (resultsSection) {
        let activeEditor = null;
        const exitEditMode = (saveValue = false) => {
            if (!activeEditor) return;
            const { card, valueInput, valueSpan, editText, icon, link } = activeEditor;
            if (saveValue) {
                const formInput = document.getElementById(link.dataset.targetInputId);
                if (formInput) formInput.value = valueInput.value;
            }
            card.classList.remove('dreamCalc__card--editing');
            valueSpan.style.display = 'block';
            valueInput.style.display = 'none';
            editText.textContent = 'Clique para editar';
            link.classList.remove('dreamResults__edit--saving');
            if (icon) icon.style.display = 'inline-block';

            if (saveValue) {
                calculateAndDisplayResults();
            }
            activeEditor = null;
        };

        resultsSection.addEventListener('click', (e) => {
            const link = e.target.closest('.dreamResults__edit');
            if (!link) return;

            e.preventDefault();
            const card = link.closest('.dreamResults__card');

            if (activeEditor && activeEditor.card !== card) {
                exitEditMode(true);
            }

            const isEditing = card.classList.contains('dreamCalc__card--editing');

            if (isEditing) {
                exitEditMode(true);
            } else {
                activeEditor = {
                    card,
                    valueSpan: card.querySelector('.dreamResults__value'),
                    valueInput: card.querySelector('.dreamResults__input'),
                    editText: card.querySelector('.dreamResults__edit-text'),
                    icon: link.querySelector('svg'),
                    link
                };

                card.classList.add('dreamCalc__card--editing');
                activeEditor.valueSpan.style.display = 'none';
                activeEditor.valueInput.style.display = 'block';
                activeEditor.valueInput.value = document.getElementById(link.dataset.targetInputId).value;
                if (link.dataset.mask === 'currency') {
                    applyCurrencyMask(activeEditor.valueInput);
                }
                activeEditor.valueInput.focus();
                activeEditor.valueInput.select();
                activeEditor.editText.textContent = 'Salvar';
                link.classList.add('dreamResults__edit--saving');
                if (activeEditor.icon) activeEditor.icon.style.display = 'none';
            }
        });

        document.addEventListener('keydown', (e) => {
            if (!activeEditor) return;
            if (e.key === 'Enter') { e.preventDefault();
                exitEditMode(true); }
            if (e.key === 'Escape') { exitEditMode(false); }
        });

        document.addEventListener('click', (e) => {
            if (activeEditor && !activeEditor.card.contains(e.target)) {
                exitEditMode(true);
            }
        });
    }
});