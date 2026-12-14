import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Cookie, Database, Camera, Download, Mail } from 'lucide-react';
import PageHeader from '@/components/ace/PageHeader';

function Secao({ icone: Icone, titulo, children }) {
  return (
    <div className="surface space-y-2 p-4 md:p-5">
      <h2 className="flex items-center gap-1.5 text-[13px] font-bold">
        <Icone className="h-4 w-4 text-primary" /> {titulo}
      </h2>
      <div className="space-y-2 text-[12.5px] leading-relaxed text-muted-foreground">{children}</div>
    </div>
  );
}

export default function Privacidade() {
  return (
    <div className="space-y-4 pb-10">
      <PageHeader
        eyebrow="Configurações"
        title="Privacidade e cookies"
        description="Como os dados cadastrados neste app são tratados."
      />

      <Secao icone={Cookie} titulo="Cookies e rastreamento">
        <p>Este app não usa cookies, pixels de propaganda, redes sociais ou qualquer ferramenta de rastreamento ou analytics de terceiros.</p>
        <p>Não há coleta de dados para fins de publicidade, e nenhuma informação é vendida ou compartilhada com empresas de marketing.</p>
      </Secao>

      <Secao icone={Database} titulo="Onde os dados ficam guardados">
        <p>Os registros (imóveis, visitas, depósitos, retornos e ciclos) ficam guardados no armazenamento local do seu navegador/dispositivo e, quando disponível, também em um espaço de nuvem vinculado à sua conta Claude, para sincronizar entre acessos.</p>
        <p>Não existe um banco de dados público: cada pessoa que usa o app vê apenas os próprios registros, isolados por conta.</p>
        <p>Se o app estiver sem conexão, os dados continuam disponíveis localmente e são enviados à nuvem assim que a conexão voltar.</p>
      </Secao>

      <Secao icone={Camera} titulo="Fotos (fachada do imóvel e focos encontrados)">
        <p>As fotos enviadas no cadastro do imóvel e nos depósitos inspecionados são reduzidas de tamanho e guardadas do mesmo jeito que os demais dados: vinculadas à sua conta, sem compartilhamento externo.</p>
        <p>Recomendação ao fotografar: evite enquadrar rostos de moradores, documentos ou placas de veículos. O objetivo da foto é registrar o imóvel e o depósito, não identificar pessoas.</p>
      </Secao>

      <Secao icone={ShieldCheck} titulo="Base legal (LGPD)">
        <p>O tratamento dos dados cadastrados (endereço do imóvel, situação de acesso, procedimentos realizados) se baseia na execução de um serviço público de vigilância em saúde, conforme a Lei nº 13.709/2018 (LGPD).</p>
        <p>Deve-se registrar apenas o necessário para a atividade de campo. O app não substitui os sistemas oficiais de vigilância epidemiológica nem armazena dados sensíveis de saúde de moradores.</p>
      </Secao>

      <Secao icone={Download} titulo="Exportar ou apagar seus dados">
        <p>Você pode baixar uma cópia completa de tudo o que foi cadastrado a qualquer momento, em Configurações → Backup e migração, e usar esse arquivo para migrar ou guardar uma cópia própria.</p>
        <p>Para apagar um registro específico, use as opções de exclusão dentro de cada tela (imóvel, visita, etc.). Para apagar todos os dados de uma vez, entre em contato com quem administra este app.</p>
      </Secao>

      <Secao icone={Mail} titulo="Dúvidas">
        <p>Dúvidas sobre como os dados deste app são usados podem ser direcionadas a quem coordena o serviço de combate a endemias no seu território.</p>
      </Secao>

      <div className="text-center">
        <Link to="/configuracoes" className="text-[12.5px] font-semibold text-primary">Voltar para Configurações</Link>
      </div>
    </div>
  );
}
