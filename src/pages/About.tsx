import React from 'react';
import { Card, CardContent } from '../components/ui/Card';
import { Users, Star, Award, Clock } from 'lucide-react';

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-pastelBlue/5 to-pastelPink/5">
      {/* Hero Section */}
      <div className="pt-24 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            About Choosedae
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Your premier destination for delightful ice cream experiences
          </p>
        </div>
      </div>

      {/* Introduction */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-6">Our Story</h2>
              <div className="prose prose-lg text-gray-600">
                <p className="mb-4">
                  Choosedae is a local ice cream store that prides itself on offering a wide variety of delectable treats.
                  From classic sundaes and refreshing fruit sodas to indulgent truffles and a rainbow of ice cream flavors,
                  we have something to satisfy every sweet tooth.
                </p>
                <p>
                  Our mission is to create memorable dessert experiences by combining quality ingredients, innovative flavors,
                  and exceptional service. We're committed to bringing joy to our customers through our delicious creations
                  and warm hospitality.
                </p>
              </div>
            </div>
            <div className="relative">
              <div className="aspect-square rounded-full bg-gradient-to-br from-pastelBlue/20 to-pastelPink/20 p-8">
                <img
                  src="https://images.pexels.com/photos/1262302/pexels-photo-1262302.jpeg"
                  alt="Ice Cream Shop"
                  className="w-full h-full object-cover rounded-full shadow-xl"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Quality</h3>
                  <Star className="h-6 w-6 text-pastelPink" />
                </div>
                <p className="text-gray-600">
                  Premium ingredients and expert craftsmanship in every scoop
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Variety</h3>
                  <Award className="h-6 w-6 text-pastelBlue" />
                </div>
                <p className="text-gray-600">
                  Extensive selection of flavors and toppings to choose from
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Service</h3>
                  <Users className="h-6 w-6 text-pastelPink" />
                </div>
                <p className="text-gray-600">
                  Friendly staff dedicated to creating perfect dessert moments
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Convenience</h3>
                  <Clock className="h-6 w-6 text-pastelBlue" />
                </div>
                <p className="text-gray-600">
                  Easy ordering and quick service for your satisfaction
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Our Team</h2>
            <p className="text-lg text-gray-600">
              Meet the talented individuals behind Choosedae
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {teamMembers.map((member, index) => (
              <Card key={index}>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {member.name}
                  </h3>
                  <p className="text-gray-600">{member.role}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Our Vision</h2>
              <p className="text-gray-600">
                To become the leading ice cream destination known for innovative flavors,
                exceptional quality, and memorable dessert experiences. We aim to expand
                our reach while maintaining the personal touch that makes each visit special.
              </p>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Our Mission</h2>
              <p className="text-gray-600">
                To create joy through delicious ice cream creations, outstanding service,
                and a welcoming atmosphere. We're committed to using quality ingredients,
                supporting our community, and making every customer feel special.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;