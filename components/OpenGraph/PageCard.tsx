import CardLayout from './CardLayout';
import CardText from './CardText';

type Props = {
  title: string;
  description: string;
  background: string;
};

export default function PageCard({ title, description, background }: Props) {
  return (
    <CardLayout background={background} centered>
      <CardText title={title} description={description} />
    </CardLayout>
  );
}
