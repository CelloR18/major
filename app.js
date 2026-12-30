// =====================================
// MAJOR ELETRÔNICA
// SISTEMA DE ORDENS DE SERVIÇO
// =====================================

// LOGIN (mantido conforme formato atual)
const USUARIO = "admin";
const SENHA = "27073013";

const STORAGE_KEYS = {
    ordens: "ordens",
    ultimoOS: "ultimoOS",
    logado: "logado"
};

// BANCO LOCAL
let ordens = carregarOrdens();

// =====================================
// ELEMENTOS
// =====================================

const busca = document.getElementById("busca");
const cpfInput = document.getElementById("cpf");

// =====================================
// UTILITÁRIOS
// =====================================

function escapeHtml(valor) {
    return String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function carregarOrdens() {
    try {
        const bruto = localStorage.getItem(STORAGE_KEYS.ordens);
        const parsed = JSON.parse(bruto || "[]");
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function parseDataBr(dataStr) {
    if (!dataStr || typeof dataStr !== "string") return null;
    const match = dataStr.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!match) return null;
    const dia = Number(match[1]);
    const mes = Number(match[2]) - 1;
    const ano = Number(match[3]);
    const data = new Date(ano, mes, dia);
    if (
        data.getFullYear() !== ano ||
        data.getMonth() !== mes ||
        data.getDate() !== dia
    ) {
        return null;
    }
    return data;
}

function formatarDataBr(data) {
    return data.toLocaleDateString("pt-BR");
}

function gerarGarantia90Dias(dataBaseStr) {
    const base = parseDataBr(dataBaseStr) || new Date();
    const garantia = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    garantia.setDate(garantia.getDate() + 90);
    return formatarDataBr(garantia);
}

function sincronizarContadorOS() {
    const maiorExistente = ordens.reduce((max, item) => {
        const num = parseInt(String(item.numeroOS || "0").replace(/\D/g, ""), 10);
        return Number.isFinite(num) && num > max ? num : max;
    }, 0);

    const ultimoSalvo = parseInt(localStorage.getItem(STORAGE_KEYS.ultimoOS) || "0", 10) || 0;
    if (maiorExistente > ultimoSalvo) {
        localStorage.setItem(STORAGE_KEYS.ultimoOS, String(maiorExistente));
    }
}

// =====================================
// LOGIN
// =====================================

function fazerLogin() {
    const user = document.getElementById("loginUser").value.trim();
    const pass = document.getElementById("loginPass").value;
    const erro = document.getElementById("loginErro");

    if (user === USUARIO && pass === SENHA) {
        localStorage.setItem(STORAGE_KEYS.logado, "sim");
        document.body.classList.add("logado");
        erro.innerText = "";
    } else {
        erro.innerText = "Usuário ou senha inválidos";
    }
}

function verificarLogin() {
    const logado = localStorage.getItem(STORAGE_KEYS.logado);
    if (logado === "sim") {
        document.body.classList.add("logado");
    } else {
        document.body.classList.remove("logado");
    }
}

function logout() {
    localStorage.removeItem(STORAGE_KEYS.logado);
    document.body.classList.remove("logado");
    location.reload();
}

// =====================================
// OS AUTOMÁTICA
// =====================================

function gerarOS() {
    sincronizarContadorOS();
    let ultimo = parseInt(localStorage.getItem(STORAGE_KEYS.ultimoOS) || "0", 10) || 0;
    ultimo += 1;
    localStorage.setItem(STORAGE_KEYS.ultimoOS, String(ultimo));
    return String(ultimo).padStart(6, "0");
}

// =====================================
// MÁSCARAS
// =====================================

if (cpfInput) {
    cpfInput.addEventListener("input", (e) => {
        let v = e.target.value.replace(/\D/g, "").slice(0, 11);
        v = v.replace(/(\d{3})(\d)/, "$1.$2");
        v = v.replace(/(\d{3})(\d)/, "$1.$2");
        v = v.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
        e.target.value = v;
    });
}

// =====================================
// NOVA ORDEM
// =====================================

function salvar() {
    const cliente = document.getElementById("cliente").value.trim();

    if (!cliente) {
        alert("Digite o nome do cliente");
        return;
    }

    const tipoEntrada = document.getElementById("tipoEntrada").value;

    const ordem = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        numeroOS: gerarOS(),
        tipoEntrada,
        cliente,
        telefone: document.getElementById("telefone").value.trim(),
        cpf: document.getElementById("cpf").value.trim(),
        email: document.getElementById("email").value.trim(),
        marca: document.getElementById("marca").value.trim(),
        modelo: document.getElementById("modelo").value.trim(),
        defeito: document.getElementById("defeito").value.trim(),
        tecnico: document.getElementById("tecnico").value.trim(),
        observacoes: document.getElementById("observacoes").value.trim(),
        servicoRealizado: "",
        valor: "",
        status: tipoEntrada === "orcamento" ? "Orçamento" : "Em Reparo",
        entrada: new Date().toLocaleString("pt-BR"),
        entrega: "",
        garantia: "",
        arquivado: false
    };

    ordens.push(ordem);
    salvarLocal();
    limparCampos();
    atualizar();
    alert("OS cadastrada com sucesso!");
}

function limparCampos() {
    [
        "tecnico",
        "cliente",
        "telefone",
        "cpf",
        "email",
        "marca",
        "modelo",
        "defeito",
        "observacoes"
    ].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.value = "";
    });
}

// =====================================
// LOCAL STORAGE
// =====================================

function salvarLocal() {
    localStorage.setItem(STORAGE_KEYS.ordens, JSON.stringify(ordens));
}

// =====================================
// BUSCA
// =====================================

function filtrar() {
    const termo = (busca?.value || "").toLowerCase().trim();

    if (!termo) {
        render(ordens);
        return;
    }

    const resultado = ordens.filter((o) =>
        [
            o.numeroOS,
            o.cliente,
            o.telefone,
            o.cpf,
            o.modelo,
            o.marca,
            o.tecnico
        ].some((campo) => String(campo || "").toLowerCase().includes(termo))
    );

    render(resultado);
}

if (busca) {
    busca.addEventListener("input", filtrar);
}

// =====================================
// ESTATÍSTICAS
// =====================================

function atualizarStats() {
    const counts = {
        totalOrdens: ordens.length,
        totalOrcamentos: ordens.filter((o) => o.status === "Orçamento").length,
        totalReparos: ordens.filter((o) => o.status === "Em Reparo").length,
        totalProntos: ordens.filter((o) => o.status === "Pronto").length,
        totalEntregues: ordens.filter((o) => o.status === "Entregue").length
    };

    Object.entries(counts).forEach(([id, valor]) => {
        const el = document.getElementById(id);
        if (el) el.innerText = String(valor);
    });
}

// =====================================
// ATUALIZAR TELA
// =====================================

function atualizar() {
    salvarLocal();
    atualizarStats();
    if (busca && busca.value.trim()) {
        filtrar();
    } else {
        render(ordens);
    }
}

// =====================================
// RENDER
// =====================================

function getStatusClass(status) {
    switch (status) {
        case "Orçamento":
            return "status-orcamento";
        case "Em Reparo":
            return "status-reparo";
        case "Pronto":
            return "status-pronto";
        case "Entregue":
            return "status-entregue";
        default:
            return "";
    }
}

function render(lista) {
    let htmlOrcamentos = "";
    let htmlReparos = "";
    let htmlProntos = "";
    let htmlEntregues = "";
    let htmlHistorico = "";

    lista.forEach((o) => {
        const statusClass = getStatusClass(o.status);
        let botoes = "";

        if (o.status === "Orçamento") {
            botoes += `
                <button class="warning" onclick="aprovarOrcamento(${o.id})">
                    Aprovar Orçamento
                </button>
            `;
        }

        if (o.status === "Em Reparo") {
            botoes += `
                <button class="blue" onclick="mudarStatus(${o.id}, 'Pronto')">
                    Marcar como Pronto
                </button>
            `;
        }

        if (o.status === "Pronto") {
            botoes += `
                <button class="green" onclick="mudarStatus(${o.id}, 'Entregue')">
                    Entregar
                </button>
            `;
        }

        botoes += `
            <button class="dark" onclick="editarOrdem(${o.id})">
                Editar
            </button>
            <button class="blue" onclick="pdf(${o.id})">
                PDF
            </button>
            ${
                o.status === "Entregue"
                    ? `<button class="danger" onclick="arquivar(${o.id})">Arquivar</button>`
                    : `<button class="danger" onclick="excluir(${o.id})">Excluir</button>`
            }
        `;

        const mostrarRecebedor =
            o.status === "Orçamento" ||
            o.status === "Pronto" ||
            o.status === "Entregue";

        const card = `
            <div class="card">
                <div class="os">OS #${escapeHtml(o.numeroOS)}</div>
                <div class="top">
                    <b>${escapeHtml(o.cliente)}</b>
                    <span class="status ${statusClass}">${escapeHtml(o.status)}</span>
                </div>
                <div class="info">
                    ${mostrarRecebedor ? `👨‍🔧 <strong>Recebido Por:</strong> ${escapeHtml(o.tecnico || "-")}<br>` : ""}
                    📞 ${escapeHtml(o.telefone || "-")}<br>
                    🪪 ${escapeHtml(o.cpf || "-")}<br>
                    📺 ${escapeHtml(o.marca || "-")} - ${escapeHtml(o.modelo || "-")}<br>
                    🛠 ${escapeHtml(o.defeito || "-")}<br>
                    ${o.servicoRealizado ? `🔧 <strong>Serviço:</strong> ${escapeHtml(o.servicoRealizado)}<br>` : ""}
                    ${o.observacoes ? `📝 <strong>Obs.:</strong> ${escapeHtml(o.observacoes)}<br>` : ""}
                    💰 ${o.valor ? `R$ ${escapeHtml(o.valor)}` : "Não informado"}<br>
                    📅 Entrada: ${escapeHtml(o.entrada)}
                    ${o.entrega ? `<br>📦 Entrega: ${escapeHtml(o.entrega)}` : ""}
                    ${o.garantia ? `<br>🛡 Garantia até: ${escapeHtml(o.garantia)}` : ""}
                </div>
                <div class="actions">${botoes}</div>
            </div>
        `;

        if (o.status === "Orçamento") htmlOrcamentos += card;
        if (o.status === "Em Reparo") htmlReparos += card;
        if (o.status === "Pronto") htmlProntos += card;
        if (o.status === "Entregue" && !o.arquivado) htmlEntregues += card;
        htmlHistorico += card;
    });

    document.getElementById("orcamentos").innerHTML = htmlOrcamentos;
    document.getElementById("reparos").innerHTML = htmlReparos;
    document.getElementById("prontos").innerHTML = htmlProntos;
    document.getElementById("entregues").innerHTML = htmlEntregues;
    document.getElementById("historico").innerHTML = htmlHistorico;
}

// =====================================
// AÇÕES DE OS
// =====================================

function aprovarOrcamento(id) {
    const ordem = ordens.find((x) => x.id === id);
    if (!ordem) return;

    const valor = prompt("Digite o valor aprovado:", ordem.valor || "");
    if (valor === null) return;

    const servico = prompt("Serviço realizado:", ordem.servicoRealizado || "");
    if (servico === null) return;

    ordem.valor = valor.trim();
    ordem.servicoRealizado = servico.trim();
    ordem.status = "Em Reparo";

    atualizar();
}

function mudarStatus(id, novoStatus) {
    const ordem = ordens.find((x) => x.id === id);
    if (!ordem) return;

    if (novoStatus === "Entregue") {
        const hojeBr = formatarDataBr(new Date());
        const dataEntrega = prompt("Data da entrega (dd/mm/aaaa):", ordem.entrega || hojeBr);
        if (dataEntrega === null) return;

        const dataLimpa = dataEntrega.trim() || hojeBr;
        if (!parseDataBr(dataLimpa)) {
            alert("Data inválida. Use o formato dd/mm/aaaa.");
            return;
        }

        ordem.entrega = dataLimpa;
        ordem.garantia = gerarGarantia90Dias(dataLimpa);
    }

    ordem.status = novoStatus;
    atualizar();
}

function editarOrdem(id) {
    const ordem = ordens.find((x) => x.id === id);
    if (!ordem) return;

    const cliente = prompt("Nome do cliente:", ordem.cliente || "");
    if (cliente === null || !cliente.trim()) return;

    const telefone = prompt("Telefone:", ordem.telefone || "");
    if (telefone === null) return;

    const aparelho = prompt("Aparelho / Marca:", ordem.marca || "");
    if (aparelho === null) return;

    const modelo = prompt("Modelo:", ordem.modelo || "");
    if (modelo === null) return;

    const defeito = prompt("Defeito informado:", ordem.defeito || "");
    if (defeito === null) return;

    const servicoRealizado = prompt("Serviço realizado:", ordem.servicoRealizado || "");
    if (servicoRealizado === null) return;

    const valor = prompt("Valor (R$):", ordem.valor || "");
    if (valor === null) return;

    const observacoes = prompt("Observações internas:", ordem.observacoes || "");
    if (observacoes === null) return;

    ordem.cliente = cliente.trim();
    ordem.telefone = telefone.trim();
    ordem.marca = aparelho.trim();
    ordem.modelo = modelo.trim();
    ordem.defeito = defeito.trim();
    ordem.servicoRealizado = servicoRealizado.trim();
    ordem.valor = valor.trim();
    ordem.observacoes = observacoes.trim();

    atualizar();
}

function excluir(id) {
    if (!confirm("Deseja excluir esta OS?")) return;
    ordens = ordens.filter((x) => x.id !== id);
    atualizar();
}

function arquivar(id) {
    const ordem = ordens.find((x) => x.id === id);
    if (!ordem) return;
    ordem.arquivado = true;
    atualizar();
}

// =====================================
// PDF PROFISSIONAL
// =====================================

function pdf(id) {
    const o = ordens.find((x) => x.id === id);
    if (!o) return;

    const w = window.open("", "_blank", "width=900,height=800");
    if (!w) {
        alert("Permita pop-ups para gerar o PDF.");
        return;
    }

    const html = `
        <!DOCTYPE html>
        <html lang="pt-BR">
        <head>
            <meta charset="UTF-8">
            <title>Ordem de Serviço #${escapeHtml(o.numeroOS)}</title>
            <style>
                * { box-sizing: border-box; }
                body {
                    margin: 0;
                    background: #f1f5f9;
                    font-family: Arial, sans-serif;
                    padding: 40px;
                }
                .container {
                    max-width: 850px;
                    margin: auto;
                    background: white;
                    border-radius: 20px;
                    overflow: hidden;
                    box-shadow: 0 10px 30px rgba(0,0,0,.15);
                }
                .header {
                    background: #0f172a;
                    color: white;
                    padding: 30px;
                }
                .header h1 { margin: 0; }
                .header p { margin-top: 8px; opacity: .85; }
                .content { padding: 30px; }
                .os {
                    display: inline-block;
                    padding: 8px 14px;
                    border-radius: 999px;
                    background: #dbeafe;
                    color: #2563eb;
                    font-weight: bold;
                    margin-bottom: 20px;
                }
                .item {
                    display: flex;
                    justify-content: space-between;
                    gap: 20px;
                    padding: 14px 0;
                    border-bottom: 1px solid #e2e8f0;
                }
                .titulo { color: #64748b; }
                .bloco {
                    margin-top: 20px;
                    background: #f8fafc;
                    padding: 20px;
                    border-radius: 14px;
                }
                .garantia {
                    margin-top: 20px;
                    background: #ecfdf5;
                    border: 1px solid #86efac;
                    padding: 20px;
                    border-radius: 14px;
                }
                .print {
                    display: block;
                    margin: 30px auto;
                    padding: 15px 25px;
                    border: none;
                    border-radius: 12px;
                    background: #22c55e;
                    color: white;
                    font-weight: bold;
                    cursor: pointer;
                }
                @media print {
                    .print { display: none; }
                    body { background: white; padding: 0; }
                }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>ELETRÔNICA MAJOR</h1>
                    <p>TEL: (21) 98070-3495 | CNPJ: 45.601.712/0001-02</p>
                </div>
                <div class="content">
                    <div class="os">OS #${escapeHtml(o.numeroOS)}</div>
                    <div class="item"><span class="titulo">Cliente</span><strong>${escapeHtml(o.cliente)}</strong></div>
                    <div class="item"><span class="titulo">Telefone</span><strong>${escapeHtml(o.telefone || "-")}</strong></div>
                    <div class="item"><span class="titulo">CPF</span><strong>${escapeHtml(o.cpf || "-")}</strong></div>
                    <div class="item"><span class="titulo">Equipamento</span><strong>${escapeHtml(o.marca || "-")} - ${escapeHtml(o.modelo || "-")}</strong></div>
                    <div class="item"><span class="titulo">Valor</span><strong>${o.valor ? "R$ " + escapeHtml(o.valor) : "-"}</strong></div>
                    <div class="item"><span class="titulo">Entrada</span><strong>${escapeHtml(o.entrada || "-")}</strong></div>
                    ${o.entrega ? `<div class="item"><span class="titulo">Entrega</span><strong>${escapeHtml(o.entrega)}</strong></div>` : ""}
                    <div class="bloco">
                        <b>Defeito Informado</b><br><br>
                        ${escapeHtml(o.defeito || "-")}
                    </div>
                    <div class="bloco">
                        <b>Serviço Realizado</b><br><br>
                        ${escapeHtml(o.servicoRealizado || "-")}
                    </div>
                    ${
                        o.garantia
                            ? `
                                <div class="garantia">
                                    <h3>Garantia de Serviço</h3>
                                    <p>Garantia válida até: <strong>${escapeHtml(o.garantia)}</strong></p>
                                    <p>Garantia legal de 90 dias sobre os serviços executados (art. 26, II do Código de Defesa do Consumidor). CNPJ: 45.601.712/0001-02.</p>
                                </div>
                            `
                            : ""
                    }
                </div>
            </div>
            <button class="print" onclick="window.print()">Salvar como PDF</button>
        </body>
        </html>
    `;

    w.document.open();
    w.document.write(html);
    w.document.close();
}

// =====================================
// BACKUP JSON (EXPORTAR / IMPORTAR)
// =====================================

// =====================================
// BACKUP JSON (EXPORTAR / IMPORTAR)
// =====================================

function exportarBackup() {
    const ultimoOS = parseInt(localStorage.getItem(STORAGE_KEYS.ultimoOS) || "0", 10) || 0;

    const pacote = {
        sistema: "Major Eletrônica",
        versaoBackup: 1,
        exportadoEm: new Date().toISOString(),
        ultimoOS,
        ordens
    };

    const blob = new Blob([JSON.stringify(pacote, null, 2)], {
        type: "application/json;charset=utf-8"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "backup-major-eletronica.json";
    a.click();
    URL.revokeObjectURL(url);
}

function importarBackup(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
        try {
            const bruto = JSON.parse(String(reader.result || "null"));

            let listaImportada = [];
            let ultimoImportado = 0;

            if (Array.isArray(bruto)) {
                listaImportada = bruto;
            } else if (bruto && typeof bruto === "object" && Array.isArray(bruto.ordens)) {
                listaImportada = bruto.ordens;
                ultimoImportado = parseInt(bruto.ultimoOS || "0", 10) || 0;
            } else {
                alert("Arquivo de backup inválido.");
                return;
            }

            const normalizadas = listaImportada
                .filter((item) => item && typeof item === "object")
                .map((item, i) => ({
                    ...item,
                    id: item.id != null ? item.id : Date.now() + i,
                    numeroOS: String(item.numeroOS ?? "").trim().padStart(6, "0"),
                    arquivado: Boolean(item.arquivado)
                }));

            const substituir = confirm(
                "Deseja SUBSTITUIR as OS atuais pelo backup? (Cancelar para mesclar por ID)"
            );

            if (substituir) {
                ordens = normalizadas;
            } else {
                const mapa = new Map(ordens.map((item) => [item.id, item]));
                normalizadas.forEach((item) => {
                    mapa.set(item.id, item);
                });
                ordens = Array.from(mapa.values());
            }

            const maiorNumero = ordens.reduce((maior, item) => {
                const n = parseInt(String(item.numeroOS || "0").replace(/\D/g, ""), 10);
                return Number.isFinite(n) && n > maior ? n : maior;
            }, ultimoImportado);

            const ultimoAtual = parseInt(localStorage.getItem(STORAGE_KEYS.ultimoOS) || "0", 10) || 0;
            const novoUltimo = Math.max(ultimoAtual, ultimoImportado, maiorNumero);
            localStorage.setItem(STORAGE_KEYS.ultimoOS, String(novoUltimo));

            atualizar();
            alert("Backup restaurado com sucesso!");
        } catch {
            alert("Não foi possível ler o arquivo JSON.");
        } finally {
            event.target.value = "";
        }
    };
    reader.readAsText(file, "utf-8");
}

// =====================================
// HISTÓRICO
// =====================================

let historicoVisivel = true;

function toggleHistorico() {
    historicoVisivel = !historicoVisivel;
    const el = document.getElementById("historico");
    if (el) {
        el.style.display = historicoVisivel ? "block" : "none";
    }
}

// =====================================
// PWA
// =====================================

if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("service-worker.js").catch(() => {});
    });
}

// =====================================
// INICIALIZAÇÃO
// =====================================

sincronizarContadorOS();
verificarLogin();
atualizar();