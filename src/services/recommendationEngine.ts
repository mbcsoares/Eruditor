import { Capacitor } from '@capacitor/core';
import cardService from './cardService';
import areaService from './areaService';
import recommendationService from './recommendationService';
import { Card, Area } from '../models';

// ==========================================
// Tipos
// ==========================================
interface SearchTerms {
  areaNames: string[];
  topKeywords: string[];
  userInterests: string[];
}

interface ExternalBook {
  title: string;
  author: string | null;
  description: string | null;
  coverUrl: string | null;
  externalId: string;
  year: string;
  details: string | null;
}

interface ExternalMovie {
  title: string;
  director: string | null;
  description: string | null;
  posterUrl: string | null;
  externalId: string;
  year: string;
  details: string | null;
}

interface ExternalArticle {
  title: string;
  author: string | null;
  description: string | null;
  externalId: string;
  year: number;
  details: string | null;
}

interface FetchResult {
  books: ExternalBook[];
  movies: ExternalMovie[];
  articles: ExternalArticle[];
}

// ==========================================
// Dicionário PT → EN para busca na OMDb
// ==========================================
// A OMDb é uma base inglesa: queries em português retornam Response:'False'.
// Este dicionário traduz os termos de área/palavra-chave mais comuns.
const PT_TO_EN: Record<string, string> = {
  // Áreas de conhecimento
  tecnologia: 'technology',
  ciência: 'science',
  história: 'history',
  filosofia: 'philosophy',
  literatura: 'literature',
  matemática: 'mathematics',
  física: 'physics',
  biologia: 'biology',
  arte: 'art',
  música: 'music',
  política: 'politics',
  economia: 'economics',
  psicologia: 'psychology',
  medicina: 'medicine',
  educação: 'education',
  direito: 'law',
  sociologia: 'sociology',
  antropologia: 'anthropology',
  arquitetura: 'architecture',
  engenharia: 'engineering',
  astronomia: 'astronomy',
  geografia: 'geography',
  comunicação: 'communication',
  administração: 'management',
  // Palavras-chave frequentes
  programação: 'programming',
  computação: 'computing',
  inteligência: 'intelligence',
  artificial: 'artificial',
  guerra: 'war',
  poder: 'power',
  mente: 'mind',
  amor: 'love',
  morte: 'death',
  vida: 'life',
  natureza: 'nature',
  espaço: 'space',
  tempo: 'time',
  futuro: 'future',
  sociedade: 'society',
  cultura: 'culture',
  linguagem: 'language',
  memória: 'memory',
  identidade: 'identity',
  revolução: 'revolution',
  inovação: 'innovation',
  criatividade: 'creativity',
  liderança: 'leadership',
  comportamento: 'behavior',
};

// ==========================================
// Motor de Recomendações
// ==========================================
class RecommendationEngine {
  private OMDbApiKey = '804030ac';

  /**
   * Coleta as preferências do usuário
   */
  async collectPreferences(userId: string): Promise<SearchTerms> {
    const cards = await cardService.findByUser(userId);
    const areas = await areaService.findByUser(userId);
    const userAreas = areas;

    // 1. Top 3 áreas com mais cartões
    const areaCardCounts: Record<string, { name: string; count: number }> = {};
    for (const area of userAreas) {
      areaCardCounts[area.id] = { name: area.name, count: 0 };
    }

    for (const card of cards) {
      if (card.mainAreaId && areaCardCounts[card.mainAreaId]) {
        areaCardCounts[card.mainAreaId].count++;
      }
    }

    const sortedAreas = Object.values(areaCardCounts)
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)
      .map((a) => a.name);

    // 2. Palavras mais frequentes nos títulos (top 5)
    const wordCounts: Record<string, number> = {};
    const stopWords = new Set([
      'de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o', 'as', 'os',
      'um', 'uma', 'uns', 'umas', 'em', 'no', 'na', 'nos', 'nas',
      'que', 'com', 'para', 'por', 'se', 'não', 'é',
      'the', 'of', 'and', 'in', 'to', 'a', 'is', 'for', 'on', 'with',
    ]);

    for (const card of cards) {
      const words = card.title
        .toLowerCase()
        .replace(/[^a-záàâãéèêíìîóòôõúùûç\s]/g, '')
        .split(/\s+/);

      for (const word of words) {
        if (word.length > 3 && !stopWords.has(word)) {
          wordCounts[word] = (wordCounts[word] || 0) + 1;
        }
      }
    }

    const topKeywords = Object.entries(wordCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([word]) => word);

    const userInterests: string[] = [];

    return {
      areaNames: sortedAreas,
      topKeywords,
      userInterests,
    };
  }

  /**
   * Busca recomendações de todas as fontes
   */
  async fetchRecommendations(userId: string): Promise<FetchResult> {
    const preferences = await this.collectPreferences(userId);
    const searchQuery = this.buildSearchQuery(preferences);
    const movieQuery = this.buildMovieSearchQuery(preferences);

    console.log('🔍 Query geral (livros/artigos):', searchQuery);
    console.log('🎬 Query para filmes (EN):', movieQuery);

    const [books, movies, articles] = await Promise.allSettled([
      this.fetchBooks(searchQuery),
      this.fetchMovies(movieQuery),
      this.fetchArticles(searchQuery),
    ]);

    return {
      books: books.status === 'fulfilled' ? books.value : [],
      movies: movies.status === 'fulfilled' ? movies.value : [],
      articles: articles.status === 'fulfilled' ? articles.value : [],
    };
  }

  /**
   * Constrói a query geral (livros e artigos aceitam português)
   */
  private buildSearchQuery(preferences: SearchTerms): string {
    const terms: string[] = [];

    if (preferences.areaNames.length > 0) {
      terms.push(preferences.areaNames[0]);
    }
    if (preferences.topKeywords.length > 0) {
      terms.push(preferences.topKeywords.slice(0, 2).join(' '));
    }

    return terms.join(' ') || 'conhecimento';
  }

  /**
   * Constrói a query para a OMDb traduzindo termos PT → EN.
   * A OMDb é uma base inglesa: queries em português retornam Response:'False'.
   * Estratégia: traduz cada termo pelo dicionário; mantém o original se não
   * encontrar tradução (pode ser um nome próprio ou já estar em inglês).
   * Fallback: 'knowledge' para garantir que sempre há algum resultado.
   */
  private buildMovieSearchQuery(preferences: SearchTerms): string {
    const translateTerm = (term: string): string => {
      const normalized = term
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, ''); // remove acentos para comparação
      return PT_TO_EN[normalized] ?? PT_TO_EN[term.toLowerCase()] ?? term;
    };

    const terms: string[] = [];

    if (preferences.areaNames.length > 0) {
      terms.push(translateTerm(preferences.areaNames[0]));
    }
    if (preferences.topKeywords.length > 0) {
      const translated = preferences.topKeywords
        .slice(0, 2)
        .map(translateTerm)
        .join(' ');
      terms.push(translated);
    }

    return terms.join(' ') || 'knowledge';
  }

  // ==========================================
  // API: Open Library (Livros)
  // ==========================================
  private async fetchBooks(query: string): Promise<ExternalBook[]> {
    try {
      const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=5&language=por`;
      const response = await fetch(url);

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();

      return (data.docs || [])
        .filter((doc: any) => doc.title)
        .map((doc: any) => ({
          title: doc.title,
          author: doc.author_name ? doc.author_name[0] : null,
          description: doc.first_sentence ? doc.first_sentence[0] : null,
          coverUrl: doc.cover_i
            ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
            : null,
          externalId: doc.key || doc.cover_edition_key || String(Date.now()),
          year: doc.first_publish_year ? String(doc.first_publish_year) : '',
          details: JSON.stringify({
            publisher: doc.publisher?.[0] || null,
            subjects: doc.subject?.slice(0, 5) || [],
            isbn: doc.isbn?.[0] || null,
          }),
        }));
    } catch (error) {
      console.error('Erro ao buscar livros:', error);
      return [];
    }
  }

  // ==========================================
  // API: OMDb (Filmes)
  // ==========================================
  private async fetchMovies(query: string): Promise<ExternalMovie[]> {
    try {
      if (!this.OMDbApiKey || this.OMDbApiKey === 'sua_chave_aqui') {
        console.warn('⚠️ Chave OMDb não configurada. Retornando resultados simulados.');
        return this.getMockMovies();
      }

      const url = `https://www.omdbapi.com/?apikey=${this.OMDbApiKey}&s=${encodeURIComponent(query)}&type=movie`;
      const response = await fetch(url);

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();

      if (data.Response === 'False') {
        console.warn('OMDb não encontrou resultados para a query:', query);
        return [];
      }

      const movies = (data.Search || []).slice(0, 5);

      const detailedMovies = await Promise.allSettled(
        movies.map((m: any) => this.fetchMovieDetails(m.imdbID))
      );

      return detailedMovies
        .filter((result) => result.status === 'fulfilled')
        .map((result: any) => result.value);
    } catch (error) {
      console.error('Erro ao buscar filmes:', error);
      return [];
    }
  }

  private async fetchMovieDetails(imdbId: string): Promise<ExternalMovie> {
    const url = `https://www.omdbapi.com/?apikey=${this.OMDbApiKey}&i=${imdbId}&plot=full`;
    const response = await fetch(url);
    const data = await response.json();

    return {
      title: data.Title || 'Título desconhecido',
      director: data.Director || null,
      description: data.Plot || null,
      posterUrl: data.Poster && data.Poster !== 'N/A' ? data.Poster : null,
      externalId: imdbId,
      year: data.Year || '',
      details: JSON.stringify({
        actors: data.Actors || null,
        genre: data.Genre || null,
        runtime: data.Runtime || null,
        rated: data.Rated || null,
        country: data.Country || null,
        language: data.Language || null,
      }),
    };
  }

  private getMockMovies(): ExternalMovie[] {
    return [
      {
        title: 'O Poder da Mente',
        director: 'Christopher Nolan',
        description: 'Um thriller psicológico que explora os limites da mente humana e a natureza da realidade.',
        posterUrl: null,
        externalId: 'mock_1',
        year: '2020',
        details: JSON.stringify({ actors: 'Desconhecido', genre: 'Thriller, Psicológico', runtime: '148 min' }),
      },
      {
        title: 'A Era do Conhecimento',
        director: 'David Fincher',
        description: 'Documentário sobre como a informação transformou a sociedade moderna.',
        posterUrl: null,
        externalId: 'mock_2',
        year: '2019',
        details: JSON.stringify({ actors: 'Desconhecido', genre: 'Documentário', runtime: '92 min' }),
      },
      {
        title: 'Entre Mundos',
        director: 'Denis Villeneuve',
        description: 'Uma exploração filosófica sobre ciência, linguagem e percepção humana.',
        posterUrl: null,
        externalId: 'mock_3',
        year: '2021',
        details: JSON.stringify({ actors: 'Desconhecido', genre: 'Ficção Científica, Drama', runtime: '155 min' }),
      },
      {
        title: 'Mentes Brilhantes',
        director: 'Ron Howard',
        description: 'A história de um gênio que desafia os limites entre razão e loucura.',
        posterUrl: null,
        externalId: 'mock_4',
        year: '2001',
        details: JSON.stringify({ actors: 'Desconhecido', genre: 'Biografia, Drama', runtime: '135 min' }),
      },
      {
        title: 'O Algoritmo',
        director: 'Alex Garland',
        description: 'Ficção científica sobre inteligência artificial e os dilemas éticos do progresso tecnológico.',
        posterUrl: null,
        externalId: 'mock_5',
        year: '2018',
        details: JSON.stringify({ actors: 'Desconhecido', genre: 'Ficção Científica', runtime: '115 min' }),
      },
    ];
  }

  // ==========================================
  // API: OpenAlex (Artigos Científicos)
  // ==========================================
  private async fetchArticles(query: string): Promise<ExternalArticle[]> {
    try {
      const url = `https://api.openalex.org/works?search=${encodeURIComponent(query)}&per_page=5&sort=cited_by_count:desc`;
      const response = await fetch(url);

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();

      return (data.results || []).map((work: any) => ({
        title: work.title || 'Título desconhecido',
        author: work.authorships?.[0]?.author?.display_name || null,
        description: work.abstract_inverted_index
          ? this.decodeAbstract(work.abstract_inverted_index)?.substring(0, 500)
          : null,
        externalId: work.id || String(Date.now()),
        year: work.publication_year || new Date().getFullYear(),
        details: JSON.stringify({
          journal: work.host_venue?.display_name || null,
          authors: work.authorships?.map((a: any) => a.author?.display_name).filter(Boolean) || [],
          citedByCount: work.cited_by_count || 0,
          openAccess: work.open_access?.is_oa || false,
          doi: work.doi || null,
        }),
      }));
    } catch (error) {
      console.error('Erro ao buscar artigos:', error);
      return [];
    }
  }

  /**
   * Decodifica o abstract do OpenAlex (formato inverted index)
   */
  private decodeAbstract(invertedIndex: Record<string, number[]>): string {
    try {
      const wordPositions: [string, number][] = [];
      for (const [word, positions] of Object.entries(invertedIndex)) {
        for (const pos of positions) {
          wordPositions.push([word, pos]);
        }
      }
      return wordPositions
        .sort((a, b) => a[1] - b[1])
        .map(([word]) => word)
        .join(' ');
    } catch {
      return '';
    }
  }

  /**
   * Salva recomendações no armazenamento local
   */
  async saveRecommendations(userId: string, results: FetchResult, matchedTerms?: SearchTerms): Promise<number> {
    let savedCount = 0;
    const matchedTermsJson = matchedTerms ? JSON.stringify({
      areas: matchedTerms.areaNames,
      keywords: matchedTerms.topKeywords,
      interests: matchedTerms.userInterests,
    }) : null;

    for (const book of results.books) {
      try {
        const existing = await recommendationService.findByExternalId('OPEN_LIBRARY', book.externalId);
        if (existing) continue;

        await recommendationService.create({
          source: 'OPEN_LIBRARY',
          externalId: book.externalId,
          title: book.title,
          author: book.author,
          description: book.description,
          contentType: 'book',
          coverImageUrl: book.coverUrl,
          year: book.year || null,
          details: book.details || null,
          matchedTerms: matchedTermsJson,
          userId,
        });
        savedCount++;
      } catch (err) {
        console.error('Erro ao salvar livro:', err);
      }
    }

    for (const movie of results.movies) {
      try {
        const existing = await recommendationService.findByExternalId('OMDB', movie.externalId);
        if (existing) continue;

        await recommendationService.create({
          source: 'OMDB',
          externalId: movie.externalId,
          title: movie.title,
          author: movie.director,
          description: movie.description,
          contentType: 'movie',
          coverImageUrl: movie.posterUrl,
          year: movie.year || null,
          details: movie.details || null,
          matchedTerms: matchedTermsJson,
          userId,
        });
        savedCount++;
      } catch (err) {
        console.error('Erro ao salvar filme:', err);
      }
    }

    for (const article of results.articles) {
      try {
        const existing = await recommendationService.findByExternalId('OPEN_ALEX', article.externalId);
        if (existing) continue;

        await recommendationService.create({
          source: 'OPEN_ALEX',
          externalId: article.externalId,
          title: article.title,
          author: article.author,
          description: article.description,
          contentType: 'article',
          coverImageUrl: null,
          year: String(article.year),
          details: article.details || null,
          matchedTerms: matchedTermsJson,
          userId,
        });
        savedCount++;
      } catch (err) {
        console.error('Erro ao salvar artigo:', err);
      }
    }

    return savedCount;
  }
}

export const recommendationEngine = new RecommendationEngine();
export default recommendationEngine;