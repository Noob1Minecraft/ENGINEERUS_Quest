import React, { useState } from 'react';
import { ArrowDown, ArrowUpRight, BookOpen, Bot, CheckCircle2, FileText, Route } from 'lucide-react';
import type { LearningChromeProps } from '../../../components/applicationChrome';
import { TRANSLATIONS } from '../../../data';
import { Alert, Badge, Button, Card, ChipGroup, EmptyState, PageHeader } from '../ui';
import { ALL_BOOKS, CATEGORY_FILTERS, LANG_FILTERS, categoryCounts, filterBooks, roadmapStages, type CategoryFilter, type LangFilter } from './learningModel';
import { LEARNING_COPY } from './learningCopy';

/** V12 Learning & books. Static roadmap (no invented completion) and the reviewed book list with filters. */
export function LearningV12({ lang, onNavigate }: LearningChromeProps) {
  const t = TRANSLATIONS[lang];
  const c = LEARNING_COPY[lang];
  const stages = roadmapStages(lang);
  const [language, setLanguage] = useState<LangFilter>('all');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const books = filterBooks(ALL_BOOKS, language, category);
  const counts = categoryCounts(ALL_BOOKS, language);

  return (
    <div className="v12-root v12-page v12-learning">
      <PageHeader
        title={t.roadmapTitle}
        description={c.subtitle}
        meta={<><Badge icon={<Route />}>{c.stagesCount(stages.length)}</Badge><Badge icon={<BookOpen />}>{c.booksCount(ALL_BOOKS.length)}</Badge></>}
        actions={<>
          <Button variant="secondary" leadingIcon={<ArrowDown />} onClick={() => document.getElementById('v12-library')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>{c.toLibrary}</Button>
          <Button variant="primary" leadingIcon={<Bot />} onClick={() => onNavigate('ai', 'tutor')}>{c.openTutor}</Button>
        </>}
      />

      <section className="v12-page__section" aria-labelledby="v12-path-title">
        <div className="v12-page__section-head">
          <div>
            <h2 id="v12-path-title" className="v12-page__h2">{c.pathTitle}</h2>
          </div>
        </div>
        <Alert tone="info">{c.pathNote}</Alert>
        <ol className="v12-path" role="list">
          {stages.map(stage => (
            <li key={stage.number} className="v12-path__stage">
              <div className="v12-path__marker" aria-hidden="true"><span className="v12-numeric">{String(stage.number).padStart(2, '0')}</span></div>
              <Card className="v12-path__card">
                <p className="v12-path__eyebrow">{c.stage(stage.number)}</p>
                <h3 className="v12-path__title">{stage.title}</h3>
                <ul className="v12-path__topics" role="list" aria-label={`${c.topics}: ${stage.title}`}>
                  {stage.topics.map(topic => <li key={topic}>{topic}</li>)}
                </ul>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section id="v12-library" className="v12-page__section v12-library" aria-labelledby="v12-library-title">
        <div className="v12-page__section-head">
          <div>
            <h2 id="v12-library-title" className="v12-page__h2">{t.libraryTitle}</h2>
            <p className="v12-page__muted">{c.librarySubtitle}</p>
          </div>
        </div>
        <Card className="v12-library__filters">
          <div className="v12-library__filter">
            <p className="v12-library__filter-label" id="v12-filter-lang">{c.langFilter}</p>
            <ChipGroup label={c.langFilter} value={language} onValueChange={value => setLanguage(value as LangFilter)}
              options={LANG_FILTERS.map(value => ({ value, label: c.langLabels[value] }))} />
          </div>
          <div className="v12-library__filter">
            <p className="v12-library__filter-label" id="v12-filter-category">{c.categoryFilter}</p>
            <ChipGroup label={c.categoryFilter} value={category} onValueChange={value => setCategory(value as CategoryFilter)}
              options={CATEGORY_FILTERS.map(value => ({ value, label: c.categories[value], count: counts[value] }))} />
          </div>
        </Card>
        <p className="v12-library__count" role="status" aria-live="polite">{c.results(books.length)}</p>
        {books.length === 0
          ? (
            <Card padding="none">
              <EmptyState icon={<BookOpen />} title={c.emptyTitle} description={c.emptyBody}
                actions={<Button variant="secondary" onClick={() => { setLanguage('all'); setCategory('all'); }}>{c.reset}</Button>} />
            </Card>
          )
          : (
            <ul className="v12-books" role="list">
              {books.map(book => (
                <li key={book.id}>
                  <article className="v12-book" aria-labelledby={`v12-book-${book.id}`}>
                    <span className="v12-book__icon" aria-hidden="true"><FileText /></span>
                    <div className="v12-book__body">
                      <h3 id={`v12-book-${book.id}`} className="v12-book__title" lang={book.lang === 'kz' ? 'kk' : book.lang}>{book.title}</h3>
                      <p className="v12-book__byline"><span className="v12-visually-hidden">{c.author}: </span>{book.author} · <span className="v12-numeric">{book.pages}</span> {c.pages}</p>
                      <p className="v12-book__description" lang={book.lang === 'kz' ? 'kk' : book.lang}>{book.description}</p>
                      <div className="v12-book__tags">
                        <Badge size="sm" tone="accent">{c.categories[book.category]}</Badge>
                        <Badge size="sm" variant="outline"><span className="v12-visually-hidden">{c.language}: </span>{c.languageNames[book.lang]}</Badge>
                        <span className="v12-book__reviewed"><CheckCircle2 aria-hidden="true" />{c.reviewed}</span>
                      </div>
                    </div>
                    <a className="v12-button v12-button--secondary v12-button--sm v12-book__open" href={book.sourceUrl} target="_blank" rel="noopener noreferrer">
                      <span className="v12-button__label">{c.open}</span>
                      <span className="v12-visually-hidden"> — {book.title} ({c.newTab})</span>
                      <span className="v12-button__icon v12-button__icon--trailing" aria-hidden="true"><ArrowUpRight /></span>
                    </a>
                  </article>
                </li>
              ))}
            </ul>
          )}
      </section>
    </div>
  );
}
