// Vertente Imóveis — formulários (Fale conosco e Anuncie seu imóvel)
//
// O contato é gravado no painel. Se não der, a tela oferece o envio pelo WhatsApp.
// O número abaixo é trocado na publicação pelo telefone das Configurações do painel.

{
const WHATSAPP = '55DDNUMERO';

const forms = document.querySelectorAll('form[data-whatsapp]');

// Preenche o assunto vindo de links (?assunto=video)
const params = new URLSearchParams(location.search);
const assunto = document.querySelector('select[name="assunto"]');
if (assunto && params.get('assunto')) {
  const opcao = [...assunto.options].find((o) => o.value === params.get('assunto'));
  if (opcao) assunto.value = opcao.value;
}
// Vindo da página de um imóvel (?imovel=412651)
const mensagem = document.querySelector('textarea[name="mensagem"]');
const codImovel = (params.get('imovel') || '').replace(/[^\w-]/g, '').slice(0, 20);
if (mensagem && codImovel && !mensagem.value) {
  mensagem.value = params.get('assunto') === 'video'
    ? `Gostaria de agendar uma visita por vídeo ao imóvel cód. ${codImovel}.`
    : `Gostaria de agendar uma visita ao imóvel cód. ${codImovel}.`;
}

// Máscara simples de telefone: (21) 99999-9999
document.querySelectorAll('input[type="tel"]').forEach((campo) => {
  campo.addEventListener('input', () => {
    const d = campo.value.replace(/\D/g, '').slice(0, 11);
    let v = d;
    if (d.length > 2) v = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length > 7) v = `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
    campo.value = v;
  });
});

forms.forEach((form) => {
  const sucesso = document.getElementById(form.dataset.sucesso);
  const link = sucesso.querySelector('a[data-link-whatsapp]');

  const titulo = sucesso.querySelector('h2'); const texto = sucesso.querySelector('p');
  const semBanco = [titulo.textContent, texto.textContent, link.textContent];

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Validação: mostra a mensagem do primeiro campo com problema
    form.querySelectorAll('.campo--erro').forEach((c) => c.classList.remove('campo--erro'));
    const invalidos = [...form.elements].filter((el) => el.willValidate && !el.checkValidity());
    if (invalidos.length) {
      invalidos.forEach((el) => el.closest('.campo')?.classList.add('campo--erro'));
      invalidos[0].focus();
      return;
    }

    // Monta a mensagem com os campos preenchidos, na ordem do formulário
    const linhas = [form.dataset.whatsapp, ''];
    form.querySelectorAll('[data-rotulo]').forEach((el) => {
      let valor = '';
      if (el.type === 'radio') {
        if (!el.checked) return;
        valor = el.value;
      } else if (el.type === 'checkbox') {
        return;
      } else if (el.tagName === 'SELECT') {
        valor = el.value ? el.options[el.selectedIndex].text : '';
      } else {
        valor = el.value.trim();
      }
      if (valor) linhas.push(`*${el.dataset.rotulo}:* ${valor}`);
    });

    link.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(linhas.join('\n'))}`;
    const { nome, telefone, email, lgpd, site, ...dados } = Object.fromEntries(new FormData(form));
    if (dados.assunto) dados.assunto = assunto.options[assunto.selectedIndex].text;
    const botao = form.querySelector('[type="submit"]');
    botao.disabled = true;
    const gravado = await enviarContato({ origem: form.id === 'form-contato' ? 'contato' : 'anuncie', nome, telefone, email, site, imovel: codImovel, consentimento: true, dados });
    botao.disabled = false;
    const [t, p, l] = gravado
      ? ['Mensagem recebida', 'Um consultor da Vertente vai retornar em horário comercial. Se preferir, adiante a conversa pelo WhatsApp.', 'Falar pelo WhatsApp']
      : semBanco;
    titulo.textContent = t; texto.textContent = p; link.textContent = l;
    sucesso.querySelector('[data-voltar]').hidden = gravado;
    form.hidden = true;
    sucesso.hidden = false;
    sucesso.focus();
  });

  sucesso.querySelector('[data-voltar]').addEventListener('click', () => {
    sucesso.hidden = true;
    form.hidden = false;
  });
});
}
