"use client";
import { useMemo, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, RotateCcw } from "lucide-react";
import { useFootballData } from "./data-provider";
import Link from "./public-link";
import { quizQuestions, quizWinner, type QuizAnswer } from "@/lib/engagement";
import styles from "./interactive-tools.module.css";

export function FootballQuiz() {
  const data = useFootballData();

  const questions = useMemo(() => quizQuestions(data), [data]);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [index, setIndex] = useState(0);
  const title = useRef<HTMLHeadingElement>(null);
  const finished = index >= questions.length;
  const question = questions[Math.min(index, questions.length - 1)];
  const answer = answers[index];
  const correct = quizWinner(question.values, question.lowerIsBetter);
  const score = answers.filter((value, i) => value === quizWinner(questions[i].values, questions[i].lowerIsBetter)).length;
  const name = (choice: QuizAnswer) => choice === "tie" ? "Both are tied" : choice === "messi" ? "Messi" : "Ronaldo";
  const fmt = (value: number, decimals = 0) => value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  function next() { setIndex(index + 1); requestAnimationFrame(() => title.current?.focus()); }
  function restart() { setAnswers([]); setIndex(0); requestAnimationFrame(() => title.current?.focus()); }
  return <section className={styles.panel} aria-label="Football quiz" data-testid="football-quiz">
    <div className={styles.heading}><span className="section-kicker">PLAY THE RECORDS</span></div>
    <div className={styles.progress} aria-hidden="true"><span style={{ width: `${answers.length / questions.length * 100}%` }}/></div>
    {!finished ? <>
      <p className={styles.muted}>{`Question ${index + 1} of ${questions.length}`} · {question.context}</p>
      <h2 className={styles.question} ref={title} tabIndex={-1}>{question.prompt}</h2>
      <div className={`action-row ${styles.answers}`} role="group" aria-label="Choose your answer">{(["messi", "ronaldo", "tie"] as const).map(choice => <button type="button" key={choice} className={styles.answer} disabled={answer !== undefined} aria-pressed={answer === choice} data-correct={answer !== undefined && choice === correct} onClick={() => setAnswers(current => current.length === index ? [...current, choice] : current)}>{name(choice)}</button>)}</div>
      {answer !== undefined && <div className={styles.feedback} role="status"><strong>{answer === correct ? "Correct answer." : "Not this time."} {`Answer: ${name(correct)}`}</strong><p>{question.metric} · Messi <b>{fmt(question.values.messi, question.decimals)}</b> / Ronaldo <b>{fmt(question.values.ronaldo, question.decimals)}</b></p><p>{question.explanation}</p><Link className="text-link" href={question.href} target="_blank" rel="noreferrer">Check the record<ArrowUpRight size={14}/></Link></div>}
      <div className={`action-row ${styles.actions}`}>{answer !== undefined && <button type="button" onClick={next}>{index === questions.length - 1 ? "See my results" : "Next question"}<ArrowRight size={14}/></button>}<span className={styles.muted}>{`Score: ${score} / ${questions.length}`}</span></div>
    </> : <>
      <h2 className={styles.question} ref={title} tabIndex={-1}>Full time. Here is your score.</h2>
      <div className={styles.number}>{fmt(score)} / {fmt(questions.length)}</div>
      <p className={styles.muted}>Review every answer below, then try the records yourself.</p>
      <div className={`action-row ${styles.actions}`}><button type="button" onClick={restart}><RotateCcw size={14}/>Play again</button></div>
      <div>{questions.map((item, i) => <section className={styles.review} key={item.id}><h3>{i + 1}. {item.prompt}</h3><p>{`Your answer: ${name(answers[i])}`} · {`Answer: ${name(quizWinner(item.values, item.lowerIsBetter))}`}</p><p>{item.metric} · Messi {fmt(item.values.messi, item.decimals)} / Ronaldo {fmt(item.values.ronaldo, item.decimals)}</p><Link className="text-link" href={item.href}>Check the record<ArrowUpRight size={13}/></Link></section>)}</div>
    </>}
    <div className={styles.note}><p>Every answer is calculated from the same published records used in our comparisons. Ties are valid answers; lower minutes per goal is better.</p><p>Your answers stay in this page and reset on reload. No account, public leaderboard or personal data is required.</p></div>
  </section>;
}
