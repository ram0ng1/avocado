import app from 'flarum/forum/app';
import DiscussionListState from 'flarum/forum/states/DiscussionListState';
import type Discussion from 'flarum/common/models/Discussion';
import type { DiscussionListParams } from 'flarum/forum/states/DiscussionListState';
import type { PaginatedListRequestParams } from 'flarum/common/states/PaginatedListState';
import { apiInclude } from '../utils';
import { stickyRank } from '../utils/sticky';

// Sem firstPost/lastPost: o ThreadCard lê resumo, curtidas e a última resposta
// de atributos da discussão, e incluir os posts custava o render do s9e de dois
// posts inteiros por card.
const FEED_INCLUDE = (): string => apiInclude('user', 'lastPostedUser', 'tags');

/**
 * `DiscussionListState` com o que os feeds em tempo real do tema precisam:
 * discussões que chegaram pelo WebSocket esperando o banner (`pendingDiscs`),
 * ids destacados como novos (`newDiscIds`), likes do próprio usuário para calar
 * o eco do realtime (`selfActionIds`), likes remotos (`updatedLikeIds`) e falhas
 * de refetch que o banner ainda conta (`wsFetchFailures`).
 */
export default class DiscussionFeedState<P extends DiscussionListParams = DiscussionListParams> extends DiscussionListState<P> {
  pendingDiscs = new Map<string, Discussion>();
  newDiscIds = new Set<string>();
  selfActionIds = new Set<string>();
  updatedLikeIds = new Set<string>();
  wsFetchFailures = 0;

  /** Garante as relações que o ThreadCard exige, seja qual for o feed. */
  requestParams(): PaginatedListRequestParams {
    const params: any = { ...super.requestParams(), include: FEED_INCLUDE() };

    // "Recentes" é a ordem padrão da API (-lastPostedAt). Mandada explícita, o
    // servidor a trata como escolha do leitor e não fixa nada: o flarum/sticky
    // e o huseyinfiliz/stickiest só ordenam (e o Stickiest só tira os fixados
    // por tag de "Todas as discussões") quando o pedido vem sem sort. Sem
    // filtro ou só com o de tag, a lista é a mesma do índice do core.
    if (this.usesServerDefaultOrder()) delete params.sort;

    return params;
  }

  /** O feed está na ordem padrão, sem busca e sem outro filtro além da tag? */
  private usesServerDefaultOrder(): boolean {
    const p: any = this.getParams();
    if ((p.sort || 'latest') !== 'latest' || p.q) return false;

    return Object.keys(p.filter || {}).every((key) => key === 'tag');
  }

  /** A tag do feed, para os fixados por tag do Stickiest (null fora de uma tag). */
  private filterTagId(): string | null {
    const slug = (this.getParams() as any).filter?.tag;
    if (typeof slug !== 'string' || !slug || slug.includes(',')) return null;

    const tag: any = app.store.getBy('tags', 'slug', slug);
    return tag?.id?.() ?? null;
  }

  /**
   * Discussões de todas as páginas carregadas, fixadas no topo (super fixadas do
   * Stickiest, depois as fixadas na tag do feed, depois as fixadas). A view itera
   * isto, não `getPages()`.
   */
  flatItems(): Discussion[] {
    const flat: Discussion[] = [];
    this.getPages().forEach((page) => {
      const items = Array.isArray(page.items) ? page.items : (page.items as any).data || [];
      items.forEach((d: any) => d && flat.push(d));
    });
    const tagId = this.filterTagId();
    flat.sort((a: any, b: any) => stickyRank(b, tagId) - stickyRank(a, tagId));
    return flat;
  }

  /**
   * Passa as chegadas pendentes para o feed: cada uma entra no topo por
   * `addDiscussion` (que deduplica) e fica marcada como nova por ~4s.
   */
  flushPending(): void {
    const pending = Array.from(this.pendingDiscs.values());
    this.pendingDiscs.clear();
    this.wsFetchFailures = 0;

    pending.forEach((disc: any) => {
      const id = String(disc.id?.() || '');
      this.addDiscussion(disc);
      this.newDiscIds.add(id);
    });

    m.redraw();
    setTimeout(() => {
      this.newDiscIds.clear();
      m.redraw();
    }, 4000);
  }

  /** Número mostrado no banner do WS. */
  pendingCount(): number {
    return this.pendingDiscs.size + this.wsFetchFailures;
  }

  isEmptyResult(): boolean {
    return !this.isInitialLoading() && !this.hasItems();
  }
}
