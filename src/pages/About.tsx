import React from 'react';
import { getImageUrl, imageFallback } from '../utils/api';

const About: React.FC = () => {
  const teamMembers = [
    {
      role: 'Project Manager & Assistant Programmer',
      name: 'Michael R. Anjao Jr.',
    },
    {
      role: 'Lead Programmer',
      name: 'Charles James CJ J. Walet',
    },
    {
      role: 'Documentation',
      name: 'Marcel Boborol',
    },
    {
      role: 'Documentation',
      name: 'Kemberly P. Contreras',
    },
    {
      role: 'Documentation',
      name: 'Dhanvie Jazareno',
    },
    {
      role: 'Documentation',
      name: 'Jun Martin C. Lubong',
    },
    {
      role: 'Documentation',
      name: 'Abegail Marquez',
    },
    {
      role: 'Documentation',
      name: 'Mark John Musico',
    },
    {
      role: 'Documentation',
      name: 'Hassanor Mustapah',
    },
    {
      role: 'Documentation',
      name: 'Aaron Pagente',
    },
    {
      role: 'Documentation',
      name: 'Aliah Samantha B. Rico',
    },
    {
      role: 'Documentation',
      name: 'Lolito Tagumpay Jr.',
    },
  ];

  const values = [
    ['Quality', 'Premium ingredients and expert craftsmanship in every scoop'],
    ['Variety', 'Extensive selection of flavors and toppings to choose from'],
    ['Service', 'Friendly staff dedicated to creating perfect dessert moments'],
    ['Convenience', 'Easy ordering and quick service for your satisfaction'],
  ];

  return (
    <div>
      <section className="mx-auto grid max-w-6xl items-end gap-12 px-4 pb-16 pt-12 sm:px-6 md:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="eyebrow">Our story</p>
          <h1 className="mt-4 text-5xl font-semibold leading-[1.05] sm:text-6xl">A small shop with a long list of sweet things.</h1>
          <div className="mt-8 max-w-xl space-y-4 text-lg leading-relaxed text-ink-soft">
            <p>
              Choosedae is a local ice cream store that prides itself on offering a wide variety of delectable treats.
              From classic sundaes and refreshing fruit sodas to indulgent truffles and a rainbow of ice cream flavors,
              we have something to satisfy every sweet tooth.
            </p>
            <p>
              Our mission is to create memorable dessert experiences by combining quality ingredients, innovative flavors,
              and exceptional service. We&apos;re committed to bringing joy to our customers through our delicious creations
              and warm hospitality.
            </p>
          </div>
        </div>
        <figure className="overflow-hidden rounded-2xl border border-line">
          <img src={getImageUrl('/uploads/products/20250513_173913_sakura_float.png')} alt="Sakura float" onError={imageFallback} className="aspect-[4/5] w-full object-cover" />
        </figure>
      </section>

      <section className="border-y border-line bg-paper">
        <dl className="mx-auto grid max-w-6xl sm:grid-cols-2 lg:grid-cols-4">
          {values.map(([title, text], i) => (
            <div key={title} className={`px-6 py-8 ${i ? 'border-t border-line sm:border-t-0 sm:border-l' : ''} ${i === 2 ? 'sm:border-l-0 lg:border-l' : ''}`}>
              <dt className="flex items-baseline gap-3 font-display text-xl font-semibold"><span className="price text-sm font-normal text-ink-muted">0{i + 1}</span>{title}</dt>
              <dd className="mt-2 text-ink-soft">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 md:grid-cols-2">
        <div>
          <h2 className="text-3xl font-semibold">Our vision</h2>
          <p className="mt-4 text-lg leading-relaxed text-ink-soft">
            To become the leading ice cream destination known for innovative flavors,
            exceptional quality, and memorable dessert experiences. We aim to expand
            our reach while maintaining the personal touch that makes each visit special.
          </p>
        </div>
        <div>
          <h2 className="text-3xl font-semibold">Our mission</h2>
          <p className="mt-4 text-lg leading-relaxed text-ink-soft">
            To create joy through delicious ice cream creations, outstanding service,
            and a welcoming atmosphere. We&apos;re committed to using quality ingredients,
            supporting our community, and making every customer feel special.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <h2 className="text-3xl font-semibold">The team</h2>
        <p className="mt-2 text-ink-soft">The people who built Choosedae.</p>
        <ul className="mt-8 grid border-t border-line sm:grid-cols-2 lg:grid-cols-3">
          {teamMembers.map((m) => (
            <li key={m.name} className="flex items-baseline justify-between gap-4 border-b border-line py-4 sm:pr-8">
              <span className="font-medium">{m.name}</span>
              <span className="text-right text-sm text-ink-muted">{m.role}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};

export default About;
