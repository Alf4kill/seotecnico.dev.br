import Link from 'next/link'
import { buildMetadata } from '@/lib/metadata'
import { site } from '@/lib/site'
import { PRIVACY_POLICY_UPDATED } from '@/lib/legal'
import { BreadcrumbJsonLd } from '@/components/seo/JsonLd'

export const metadata = buildMetadata({
  title: 'Política de privacidade',
  description:
    'Como o SEO Técnico trata seus dados: cookies de analytics somente com consentimento, sem cadastro, sem venda de dados. Transparência conforme a LGPD.',
  path: '/politica-de-privacidade',
})

export default function PoliticaDePrivacidadePage() {
  return (
    <section className="container-xl py-12 lg:py-16">
      <BreadcrumbJsonLd
        items={[
          { name: 'Home', path: '/' },
          { name: 'Política de privacidade', path: '/politica-de-privacidade' },
        ]}
      />

      <p className="eyebrow mb-5 flex items-center gap-3.5 text-primary">

        <span aria-hidden="true" className="h-[3px] w-10 bg-primary" />

        Projeto · LGPD

      </p>

      <h1 className="font-display text-[clamp(2.25rem,1.4rem+3.2vw,4rem)] font-bold leading-[1.02] tracking-[-0.025em] text-foreground">
        Política de privacidade
      </h1>

      <p className="mt-4 text-sm text-muted">
        Atualizada em <time dateTime={PRIVACY_POLICY_UPDATED}>13 de dezembro de 2026</time>.
      </p>

      <div className="rich-text mt-10 max-w-[68ch]">
        <p>
          O {site.name} ({new URL(site.url).hostname}) é um site de conteúdo e
          ferramentas gratuitas. Esta página explica, em linguagem direta, quais
          dados são tratados e por quê — em conformidade com a Lei Geral de
          Proteção de Dados (LGPD, Lei nº 13.709/2018).
        </p>

        <h2>O que coletamos (e o que não coletamos)</h2>
        <ul>
          <li>
            <strong>Não há cadastro, login nem formulários</strong> que
            armazenem dados pessoais. As ferramentas funcionam sem identificação
            e não guardam o que você digita nelas.
          </li>
          <li>
            <strong>Medição de audiência e de desempenho (Google Analytics 4,
            via Google Tag Manager):</strong> usada apenas para entender quais
            páginas e ferramentas são úteis e quanto as páginas demoram para
            carregar e responder (Core Web Vitals). Os cookies de analytics só
            são ativados <strong>depois do seu consentimento</strong> no banner
            — o padrão é negado (Consent Mode v2). Enquanto o consentimento
            estiver negado, as tags do Google ainda enviam sinais{' '}
            <strong>sem cookies</strong> e sem identificador guardado no seu
            navegador (o modo &ldquo;avançado&rdquo; do Consent Mode). Recusar
            não altera nenhuma funcionalidade do site.
          </li>
          <li>
            <strong>Não vendemos nem compartilhamos dados</strong> com terceiros
            para fins comerciais, e não veiculamos anúncios.
          </li>
        </ul>

        <h2>Telemetria de requisições e rastreadores automatizados</h2>
        <p>
          O servidor conta, de forma <strong>anônima</strong>, as requisições de
          página que recebe — para medir se e como <strong>rastreadores
          automatizados de IA</strong> (como os da OpenAI, Anthropic, Perplexity
          e Google) leem o conteúdo publicado, e para distinguir tráfego
          automatizado de tráfego humano. Dessa contagem são registrados apenas{' '}
          <strong>o caminho da página, o nome do rastreador quando ele se
          identifica, e sinais técnicos derivados</strong> (por exemplo, se a
          requisição tem o formato de um navegador real). Nenhum endereço IP,
          nenhum cabeçalho bruto e nenhum dado pessoal é armazenado, e tudo vai
          para uma propriedade de análise separada da usada para visitantes
          humanos.
        </p>
        <p>
          Para correlacionar requisições da mesma rede sem identificar ninguém,
          é registrado um <strong>código de rede truncado e embaralhado</strong>{' '}
          (um hash com sal da sub-rede, não do endereço completo), cujo sal
          muda todo mês — o que impede que o código se acumule como um
          identificador durável. Quando uma requisição alega ser de um
          rastreador conhecido, o endereço IP é comparado <strong>na hora, em
          memória</strong>, com as faixas de rede publicadas pelo próprio
          fornecedor, apenas para verificar a alegação; o que vai para essa
          propriedade de análise é o veredito, nunca o endereço.
        </p>
        <p>
          <strong>Registro de rastreadores de IA no ZOOT.</strong> As
          requisições que se declaram rastreadores de IA conhecidos (pelo{' '}
          <em>user agent</em>) também são registradas no ZOOT, um serviço de
          medição do próprio autor do site, hospedado na Cloudflare, para
          estudar como esses rastreadores leem o conteúdo. Requisições de
          navegadores comuns não vão para o ZOOT. Para cada requisição de
          rastreador são registrados a data e a hora, o domínio e o caminho
          da página (sem parâmetros, exceto <code>utm_source</code>), o
          método, o <em>user agent</em>, os cabeçalhos <code>Accept</code> e{' '}
          <code>Signature-Agent</code>, o domínio de origem (do{' '}
          <code>Referer</code>, sem o caminho), o nome do rastreador e o nível
          de verificação. Do endereço IP vai só a sub-rede truncada (/24 em
          IPv4, /48 em IPv6), <strong>exceto</strong> quando o endereço está
          numa faixa de rede publicada pelo próprio fornecedor do rastreador:
          aí o IP completo é registrado, porque é um endereço que o fornecedor
          tornou público, e é apagado depois de 90 dias, ficando só a
          sub-rede. Nada disso usa cookies, é vendido ou é compartilhado.
        </p>
        <p>
          <strong>Uma exceção: as páginas de laboratório de endereço secreto</strong>{' '}
          (em <code>/lab/</code>), que existem para testar assistentes de IA,
          não têm link em lugar nenhum e só são enviadas pelo autor ao assistente
          testado. Nelas também são registrados o <em>user agent</em>, os
          cabeçalhos <code>Accept</code>, <code>Accept-Language</code>,{' '}
          <code>Sec-Fetch-Mode</code> e <code>Sec-Fetch-Dest</code>, o
          país de origem e o nome da lista pública de faixas de rede (de um
          fornecedor como Google ou OpenAI) em que o endereço está, se estiver
          em alguma. O endereço IP continua não sendo registrado.
        </p>
        <p>
          Esses registros tratam de requisições, não de pessoas: não
          identificam você individualmente e não dependem do banner de
          consentimento. Está
          descrita aqui porque um site cuja proposta é medição transparente
          deve dizer tudo o que mede.
        </p>

        <h2>Sua escolha</h2>
        <p>
          Você pode aceitar ou recusar a medição de audiência no banner de
          consentimento. A escolha fica registrada no seu navegador
          (localStorage) e pode ser revertida a qualquer momento limpando os
          dados do site no navegador — o banner será exibido novamente na
          próxima visita. O navegador guarda também o tema que você escolher
          (claro ou escuro), só para manter a escolha entre as páginas.
        </p>

        <h2>Seus direitos (LGPD)</h2>
        <p>
          A LGPD garante a você direitos como confirmação de tratamento,
          acesso, correção e eliminação de dados pessoais. Como este site não
          mantém base de dados pessoais própria (o ZOOT registra requisições
          de rastreadores automatizados, não de visitantes), o único
          tratamento relevante é a estatística de audiência do Google
          Analytics, que é agregada e não
          identifica você individualmente.
        </p>

        <h2>Contato</h2>
        <p>
          Dúvidas sobre esta política podem ser enviadas pelos canais públicos
          indicados na página <Link href="/sobre" title="Sobre o projeto">Sobre</Link>.
        </p>
      </div>
    </section>
  )
}
